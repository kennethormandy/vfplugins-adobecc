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
      activeFontIndex: 0,
      activeNamedInstanceIndex: 0,
      activeAxes: {}
    };

    this.ccFonts = [];
    this.systemVariableFontsKeys = [];
    this.systemVariableFonts = {};
    this.getSystemFonts = this.getSystemFonts.bind(this);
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

      this.ccFonts.forEach(font => {
        if (res[font.family] && !matched[font.family]) {
          matched[font.family] = res[font.family];
        }
      });

      // console.log(matched);
      this.systemVariableFonts = matched;
      this.systemVariableFontsKeys = Object.keys(this.systemVariableFonts);

      let newActiveFont = this.getFontByIndex(state.activeFontIndex);
      this.setState({
        hasMatchedFonts: true,
        activeAxes: this.getAxesDefaultValues(
          newActiveFont.fvar.axes,
          state.activeAxes
        )
      });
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

  getFontByIndex(activeFontIndex) {
    if (this.ccFonts.length >= 1) {
      let activeFontKey = this.systemVariableFontsKeys[activeFontIndex];
      let activeFont = this.systemVariableFonts[activeFontKey];

      return activeFont;
    }

    return null;
  }

  render() {
    const state = this.state;

    let activeFont = null;
    let activeNamedInstance = null;
    let activeFontKey;
    if (this.ccFonts.length >= 1) {
      activeFontKey = this.systemVariableFontsKeys[state.activeFontIndex];
      activeFont = this.systemVariableFonts[activeFontKey];
      if (activeFont) {
        activeNamedInstance =
          activeFont.fvar.instances[state.activeNamedInstanceIndex];
      }
    }

    return (
      <div className="FamilyControls">
        {state.inCEPEnvironment === true &&
        this.systemVariableFontsKeys.length === 0 ? (
          <div>Loading font data…</div>
        ) : null}
        <label className="label">
          <strong className="label-text">Variable Fonts</strong>
          <select
            name="activeFontIndex"
            selected={state.activeFontIndex}
            onChange={e => {
              let newActiveFontIndex = parseInt(e.target.value, 10);
              let newActiveFont = this.getFontByIndex(newActiveFontIndex);

              this.setState({
                activeFontIndex: newActiveFontIndex,
                activeNamedInstance: 0,
                activeAxes: this.getAxesDefaultValues(
                  newActiveFont.fvar.axes,
                  this.state.activeAxes
                )
              });
            }}
          >
            {this.systemVariableFontsKeys.map((adobeName, index) => {
              let font = this.systemVariableFonts[adobeName];
              let keyStr = `option_${index}`;
              return (
                <option key={keyStr} value={index}>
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
          onChange={e => {
            this.setState(
              {
                activeNamedInstanceIndex: e.target.value
              },
              () => {
                let adobeName = activeFontKey;
                let axes = activeNamedInstance.coordinates;
                return this.setTextFont(adobeName, axes);
              }
            );
          }}
        />
        {activeFont ? (
          <VariableFontControls
            axes={state.activeAxes}
            font={activeFont}
            fontKey={activeFontKey}
            onChange={e => {
              // TOOD e.target.name?
              let axisTag = e.target.getAttribute("data-tag");
              let value = parseFloat(e.target.value, 10);
              let newState = {
                // Preserve the existing activeAxes values,
                // we only want to change one
                activeAxes: Object.assign(state.activeAxes)
              };
              newState.activeAxes[axisTag] = value;

              this.setState(newState, () => {
                let adobeName = activeFontKey;
                let axes = this.state.activeAxes;
                return this.setTextFont(adobeName, axes);
              });
            }}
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
