// Copyright 2020 Google LLC
//
// Licensed under the Apache License, Version 2.0 (the “License”);
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     https://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an “AS IS” BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import React, { Component } from "react";
import VariableFontControls from "./VariableFontControls";
import NamedInstanceControls from "./NamedInstanceControls";
import vfString from "cep-vfstring";

// TODO This is set in three places, make it an environment variable?
// - package.json
// - src/shared.js
// - src/jsx/index.jsx.js
const id = "com.vfplugins.vfplugins-adobecc";

class FamilyControls extends Component {
  constructor() {
    super();

    this.state = {
      name: undefined,
      version: undefined,
      extensionPath: undefined,
      inCEPEnvironment: false,
      hasMatchedFonts: false,
      activeFontKey: null,
      activeNamedInstanceIndex: 0,
      activeAxes: {}
    };

    this.ccFonts = [];
    this.systemVariableFontsIndex = [];
    this.systemVariableFonts = {};

    this.getSystemFonts = this.getSystemFonts.bind(this);
    this.onChangeFamily = this.onChangeFamily.bind(this);
    this.onChangeNamedInstance = this.onChangeNamedInstance.bind(this);
    this.onChangeAxisValue = this.onChangeAxisValue.bind(this);
  }

  async componentDidMount() {
    const {
      inCEPEnvironment,
      evalExtendscript,
      getExtensionPath
    } = await import("cep-interface");

    if (inCEPEnvironment()) {
      const info = await evalExtendscript(`$.global["${id}"].getInfo()`);
      const extensionPath = await getExtensionPath();
      this.ccFonts = info.fonts || [];
      this.setState({
        name: info.name,
        version: info.version,
        extensionPath: extensionPath,
        inCEPEnvironment: true
      });
    }

    this.getSystemFonts();
  }

  async getSystemFonts() {
    const state = this.state;
    const { inCEPEnvironment } = await import("cep-interface");
    let matched = {};

    if (inCEPEnvironment()) {
      const { getVariableFontData } = await import("../font-manager");

      let res = await getVariableFontData();

      if (this.ccFonts && this.ccFonts.length >= 1) {
        this.ccFonts.forEach(font => {
          if (
            font &&
            font.family &&
            res[font.family] &&
            !matched[font.family]
          ) {
            matched[font.family] = res[font.family];
          }
        });

        this.systemVariableFonts = matched;
        this.systemVariableFontsIndex = Object.keys(this.systemVariableFonts);

        let firstKey = this.systemVariableFontsIndex[0];
        let newActiveFont = this.systemVariableFonts[firstKey];
        this.setState({
          hasMatchedFonts: true,
          activeFontKey: firstKey,
          activeAxes: this.getAxesDefaultValues(
            newActiveFont.fvar.axes,
            state.activeAxes
          )
        });
      }
    }
  }

  getAxesDefaultValues(axes, activeAxesState) {
    let result = {};
    if (!axes || !axes.length) {
      return result;
    }

    // Clear the existing axes value state
    if (activeAxesState) {
      Object.keys(activeAxesState).forEach((axisTag, index) => {
        result[axisTag] = undefined;
      });
    }

    // Add new default values
    axes.forEach((axis, index) => {
      result[axis.tag] = axis.defaultValue || 0;
    });

    return result;
  }

  // Call setTextFont in ExtendScript, to actually update
  // the font in the Adobe app.
  async setTextFont(adobeName, axes) {
    const { inCEPEnvironment, evalExtendscript } = await import(
      "cep-interface"
    );

    if (!adobeName || !axes) {
      return;
    }

    if (inCEPEnvironment()) {
      let axesString = JSON.stringify(axes);

      // TODO May need to move split and join into CEP library now,
      // compare to previous versions of Illustrator
      let adobeFontName = vfString.format(
        adobeName.split(" ").join(""),
        axes,
        "_"
      );

      await evalExtendscript(
        `$.global["${id}"].setTextFont("${adobeFontName}")`
      );
    }
  }

  onChangeFamily(e) {
    const newActiveFontKey = e.target.value;
    let newActiveFont = this.systemVariableFonts[newActiveFontKey];
    console.log("newActiveFont", newActiveFont);

    this.setState({
      activeFontKey: newActiveFontKey,
      activeNamedInstanceIndex: 0,
      activeAxes: this.getAxesDefaultValues(
        newActiveFont.fvar.axes,
        this.state.activeAxes
      )
    });
  }

  onChangeNamedInstance(e) {
    const state = this.state;
    const newIndex = parseInt(e.target.value, 10);

    const activeFontKey = state.activeFontKey;
    const activeFont = this.systemVariableFonts[activeFontKey];
    const activeNamedInstance = activeFont.fvar.instances[newIndex];

    this.setState(
      {
        activeNamedInstanceIndex: newIndex,
        activeAxes: activeNamedInstance.coordinates
      },
      () => {
        const adobeName = activeFontKey;
        const axes = activeNamedInstance.coordinates;
        return this.setTextFont(adobeName, axes);
      }
    );
  }

  onChangeAxisValue(e) {
    const state = this.state;
    const axisTag = e.target.name;
    const activeFont = this.systemVariableFonts[state.activeFontKey];
    let value = parseFloat(e.target.value, 10);
    let newState = {
      // Preserve the existing activeAxes values,
      // we only want to change one
      activeAxes: Object.assign(state.activeAxes)
    };
    newState.activeAxes[axisTag] = value;

    this.setState(newState, () => {
      let adobeName = state.activeFontKey;
      let axes = state.activeAxes;
      return this.setTextFont(adobeName, axes);
    });
  }

  render() {
    const state = this.state;
    const activeFontKey = state.activeFontKey;

    let activeFont = null;
    let activeNamedInstance = null;
    if (this.ccFonts.length >= 1) {
      activeFont = this.systemVariableFonts[activeFontKey];
      if (activeFont) {
        activeNamedInstance =
          activeFont.fvar.instances[state.activeNamedInstanceIndex];
      }
    }

    return (
      <div>
        <label className="label">
          <strong className="label-text">Variable Fonts</strong>
          <select
            name="activeFontKey"
            selected={state.activeFontKey || "default"}
            onChange={this.onChangeFamily}
          >
            {this.systemVariableFontsIndex.length === 0 ? (
              <option name="default" disabled selected={!state.activeFontKey}>
                Loading…
              </option>
            ) : null}
            {this.systemVariableFontsIndex.map((adobeName, index) => {
              let font = this.systemVariableFonts[adobeName];
              let keyStr = `option_${index}`;
              return (
                <option key={keyStr} value={adobeName}>
                  {adobeName}
                </option>
              );
            })}
          </select>
        </label>
        <NamedInstanceControls
          font={activeFont}
          fontKey={activeFontKey}
          name="activeNamedInstanceIndex"
          selected={state.activeNamedInstanceIndex}
          onChange={this.onChangeNamedInstance}
        />
        {activeFont ? (
          <VariableFontControls
            axes={state.activeAxes}
            font={activeFont}
            fontKey={activeFontKey}
            onChange={this.onChangeAxisValue}
          />
        ) : null}
        <h2>Debug</h2>
        <pre>
          <code>{JSON.stringify(state, 0, 2)}</code>
        </pre>
      </div>
    );
  }
}

export default FamilyControls;
