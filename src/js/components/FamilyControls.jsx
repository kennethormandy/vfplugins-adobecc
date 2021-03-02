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

    // Add new default values
    axes.forEach((axis, index) => {
      result[axis.tag] = axis.defaultValue || 0;
    });

    return result;
  }

  // TODO Consider handling all this once when the family changes, rather
  //      than each time the sliders change.
  handleInDesignQuirks(adobeFontName, axes, { activeFont, allAxesLabels }) {
    const tab = String.fromCharCode(9);
    const adobeFamilyName = adobeFontName.split(tab)[0];
    if (!activeFont || !activeFont.fvar) {
      console.warn("Missing active Variable Font");
      return adobeFontName;
    }

    let tagsToReplaceWithNames = {};
    let partialTagsToReplaceWithNames = {};
    let lastInstance =
      activeFont.fvar.instances[activeFont.fvar.instances.length - 1];
    activeFont.fvar.instances.forEach(function(namedInstance, i) {
      if (namedInstance.coordinates) {
        let namedKey = vfString.format(
          adobeFamilyName,
          namedInstance.coordinates
        );
        if (namedInstance.name && namedInstance.name.en) {
          let newAdobeFontName = `${adobeFamilyName}${tab}${namedInstance.name.en}`;
          tagsToReplaceWithNames[namedKey] = newAdobeFontName;
          let remainder = namedKey.toString().split(String.fromCharCode(9))[1];
          remainder = remainder.split("_");
          remainder.forEach(function(str, j) {
            if (!partialTagsToReplaceWithNames.hasOwnProperty(str)) {
              let strIndex = str.length - 4;
              let strTag = str.slice(strIndex);
              let strValue = str.slice(0, strIndex);
              if (strValue) {
                strValue = parseFloat(strValue, 10);
              }

              let coordMaxValue = lastInstance.coordinates[strTag];

              // 3. If it’s larger than the half way point on the axis scale, use
              //    the Named Instance name from the max value. Otherwise, use
              //    the Named Instance name from the min value. For example:
              if (strValue >= coordMaxValue / 2) {
                partialTagsToReplaceWithNames[str] = lastInstance.name.en;
              } else {
                partialTagsToReplaceWithNames[str] =
                  activeFont.fvar.instances[0].name.en;
              }
            }
          });
        }
      }
    });

    // The combination of tags matches exactly with a Named Instance. In ILST,
    // this is handled by the application, but in IDSN, we have to manually
    // swap the vfString.format result for the Named Instance
    if (
      typeof tagsToReplaceWithNames[adobeFontName] !== "undefined" &&
      tagsToReplaceWithNames.hasOwnProperty(adobeFontName)
    ) {
      return tagsToReplaceWithNames[adobeFontName];
    }

    // TODO This isn’t being used?
    // Get the min, max, and default values, and remove them from the axes
    // data that is used to create the Variable Font string. InDesign omits
    // these values, the same way that Illustrator omits zero values—except
    // we need the parsed VF to determine the former, while the latter is taken
    // care of within the vfString.format library function.
    let tagsToRemove = [];
    activeFont.fvar.axes.forEach((axis, i) => {
      ["defaultValue", "minValue", "maxValue"].forEach((valueName, i) => {
        if (typeof axis[valueName] !== "undefined" && axis[valueName] >= 0) {
          let obj = {};
          obj[axis.tag] = axis[valueName];
          let newString = vfString.format("UNUSED", obj);
          if (newString && newString.includes(tab)) {
            newString = newString.split(tab)[1];
            if (tagsToRemove.indexOf(newString) === -1) {
              tagsToRemove.push(newString);
            }
          }
        }
      });
    });

    adobeFontName = adobeFontName.replace(tab, `${tab}_`).split("_");

    tagsToRemove.forEach(function(item, index) {
      var testStringIndex = adobeFontName.indexOf(item);
      if (testStringIndex !== -1) {
        adobeFontName.splice(testStringIndex, 1);
      }
    });

    adobeFontName = adobeFontName.join("_").replace(`${tab}_`, tab);

    // This is kind of redundant since we also loop through axes above after
    // getting them out of the string / activeFont.fvar.axes
    // Maybe we should be using axes there instead?
    let fallbackAxesInDesign = [];

    Object.keys(axes).forEach(axisTag => {
      let value = axes[axisTag];

      // We want 0 values here still
      if (axisTag && typeof value !== "undefined") {
        let valueInDesign = parseFloat(value, 10).toFixed(3);
        axes[axisTag] = valueInDesign;
        let typicalFormat = `${valueInDesign}${axisTag}`;
        if (
          typeof partialTagsToReplaceWithNames[typicalFormat] !== "undefined" &&
          partialTagsToReplaceWithNames[typicalFormat]
        ) {
          // Named Instance Name as part of string, ex.
          // “ExtraLight” instead of “Weight-0.000”
          fallbackAxesInDesign.push(
            partialTagsToReplaceWithNames[typicalFormat]
          );
        } else {
          fallbackAxesInDesign.push(
            `${allAxesLabels[axisTag]}-${valueInDesign}`
          );
        }
      }
    });

    let fallback = `${adobeFamilyName}${tab}${fallbackAxesInDesign.join(" ")}`;

    // TODO Consider improving how these are returned, and moving this
    //      entire function to a utility file, so that it’s easier to copy
    //      or use outside of React.
    return [adobeFontName, fallback];
  }

  // Call setTextFont in ExtendScript, to actually update
  // the font in the Adobe app.
  async setTextFont(adobeName, axes, appSpecificContext) {
    const { inCEPEnvironment, evalExtendscript } = await import(
      "cep-interface"
    );

    if (!adobeName || !axes) {
      return;
    }

    let adobeFontName = vfString.format(adobeName, axes);
    let fallback = "";

    if (
      typeof __adobe_cep__ !== "undefined" &&
      JSON.parse(__adobe_cep__.getHostEnvironment()).appId === "IDSN"
    ) {
      let resultInDesign = this.handleInDesignQuirks(
        adobeFontName,
        axes,
        appSpecificContext
      );
      adobeFontName = resultInDesign[0];
      fallback = resultInDesign[1];
    }

    if (inCEPEnvironment()) {
      let fallbackArg = fallback ? `, "${fallback}"` : "";
      await evalExtendscript(
        `$.global["${id}"].setTextFont("${adobeFontName}"${fallbackArg})`
      );
    }
  }

  onChangeFamily(e) {
    const newActiveFontKey = e.target.value;
    let newActiveFont = this.systemVariableFonts[newActiveFontKey];

    this.setState({
      activeFontKey: newActiveFontKey,
      activeNamedInstanceIndex: 0,
      activeAxes: this.getAxesDefaultValues(
        newActiveFont.fvar.axes,
        this.state.activeAxes
      )
    });
  }

  // Converts:
  // [ { tag: "wght", name: { en: "Weight" } } ]
  // Into:
  // { wght: "Weight" }
  getAxesLabelsObject(axes) {
    let allAxesLabels = {};
    if (axes && axes.length >= 1) {
      axes.forEach(axis => {
        if (axis && axis.name && axis.tag) {
          let name = typeof axis.name === "string" ? axis.name : axis.name.en;
          allAxesLabels[axis.tag] = axis.name.en;
        }
      });
    }

    return allAxesLabels;
  }

  onChangeNamedInstance(e) {
    const state = this.state;
    const newIndex = parseInt(e.target.value, 10);

    const activeFontKey = state.activeFontKey;
    const activeFont = this.systemVariableFonts[activeFontKey];
    const activeNamedInstance = activeFont.fvar.instances[newIndex];
    const allAxesLabels = this.getAxesLabelsObject(activeFont.fvar.axes);

    this.setState(
      {
        activeNamedInstanceIndex: newIndex,
        activeAxes: activeNamedInstance.coordinates
      },
      () => {
        const adobeName = activeFontKey;
        const axes = activeNamedInstance.coordinates;
        return this.setTextFont(adobeName, axes, { activeFont, allAxesLabels });
      }
    );
  }

  onChangeAxisValue(e) {
    const state = this.state;
    const axisTag = e.target.name;
    const activeFont = this.systemVariableFonts[state.activeFontKey];
    const allAxesLabels = this.getAxesLabelsObject(activeFont.fvar.axes);

    console.log(e.target.value);
    if (!e.target || (!e.target.value && !e.target.valueAsNumber)) {
      return;
    }

    let value = e.target.value;
    if (typeof e.target.valueAsNumber) {
      value = e.target.valueAsNumber;
    } else {
      value = parseFloat(e.target.value, 10);
    }

    if (typeof value !== "number" || Number.isNaN(value)) {
      return;
    }

    let newState = {
      // Preserve the existing activeAxes values,
      // we only want to change one
      activeAxes: Object.assign({}, state.activeAxes)
    };
    newState.activeAxes[axisTag] = value;

    this.setState(newState, () => {
      let adobeName = state.activeFontKey;
      let axes = state.activeAxes;
      return this.setTextFont(adobeName, axes, { activeFont, allAxesLabels });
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
            value={state.activeFontKey || "default"}
            onChange={this.onChangeFamily}
          >
            {this.systemVariableFontsIndex.length === 0 ? (
              <option name="default" value="default" disabled>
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
          value={state.activeNamedInstanceIndex}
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
