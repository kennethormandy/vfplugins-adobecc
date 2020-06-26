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
      isWithMatchedFonts: false,
      activeFontIndex: 0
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
      this.setState({
        isWithMatchedFonts: true
      });
    }
  }

  render() {
    let activeFont = false;
    let activeFontKey;
    if (this.ccFonts.length >= 1) {
      activeFontKey = this.systemVariableFontsKeys[this.state.activeFontIndex];
      activeFont = this.systemVariableFonts[activeFontKey];
    }

    return (
      <div className="FamilyControls">
        {this.state.inCEPEnvironment === true &&
        this.systemVariableFontsKeys.length === 0 ? (
          <div>Loading font data…</div>
        ) : null}
        <select
          selected={this.state.activeFontIndex}
          onChange={e => {
            this.setState({
              activeFontIndex: e.target.value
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
        <div>
          {activeFont && activeFont.fvar.axes ? (
            <VariableFontControls fontKey={activeFontKey} font={activeFont} />
          ) : null}
        </div>
        <h2>Debug</h2>
        <div>
          <button onClick={this.getSystemFonts}>
            Manually get system font data again
          </button>
        </div>
        <pre>
          <code>{JSON.stringify(this.state, 0, 2)}</code>
        </pre>
      </div>
    );
  }
}

export default FamilyControls;
