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
import PropTypes from "prop-types";
import vfString from "cep-vfstring";

// TODO This is set in three places, make it an environment variable?
// - package.json
// - src/shared.js
// - src/jsx/index.jsx.js
export const id = "com.vfplugins.vfplugins-adobecc";

class VariableFontControls extends Component {
  constructor(props) {
    super(props);

    let initialState = this.getDefaultValues(props.font.fvar.axes);
    this.state = initialState;

    this.handleChange = this.handleChange.bind(this);
  }

  getDefaultValues(axes, currentState) {
    let result = {};
    if (!axes || !axes.length) {
      return result;
    }

    // Set existing state to null
    if (currentState) {
      Object.keys(currentState).forEach((axisTag, index) => {
        result[axisTag] = undefined;
      });
    }

    // Add new default values
    axes.forEach((axis, index) => {
      result[axis.tag] = axis.defaultValue || 0;
    });

    return result;
  }

  async setTextFont(obj) {
    const { inCEPEnvironment, evalExtendscript } = await import(
      "cep-interface"
    );

    if (inCEPEnvironment()) {
      let axesString = JSON.stringify(obj.axes);
      // console.log("Set Text Font (JS…) 39", axesString);

      // TODO May need to move split and join into CEP library now,
      // compare to previous versions of Illustrator
      let adobeFontName = vfString.format(
        obj.adobeName.split(" ").join(""),
        obj.axes,
        "_"
      );
      console.log(adobeFontName);

      await evalExtendscript(
        `$.global["${id}"].setTextFont("${adobeFontName}")`
      );
    }
  }

  handleChange(e) {
    let axisTag = e.target.getAttribute("data-tag");
    let value = parseFloat(e.target.value, 10);
    let newState = {};
    newState[axisTag] = value;
    this.setState(newState, () => {
      this.setTextFont({
        adobeName: this.props.fontKey,
        axes: this.state
      });
    });
  }

  componentDidUpdate(prevProps, prevState, snapshot) {
    // Reset state to default values of new family, and
    // also avoid carrying the value of one axis in one
    // family to another. Alternatively, could make this
    // a stateless component, but I think that will be
    // necessary for other hooks
    if (
      prevProps.fontKey !== this.props.fontKey &&
      this.props.font &&
      this.props.font.fvar &&
      this.props.font.fvar.axes
    ) {
      let resetState = this.getDefaultValues(
        this.props.font.fvar.axes,
        this.state
      );
      this.setState(resetState);
    }
  }

  render() {
    const props = this.props;
    const state = this.state;
    const font = props.font;

    return (
      <div>
        {font.fvar.axes.map((axis, index) => {
          let keyStr = `${axis.tag}_${index}`;
          let label = axis.name.en || axis.name[Object.keys(axis.name)[0]];
          let value = state[axis.tag];
          if (!value && value !== 0) {
            return null;
          }

          let labelValue = ` (${value.toString()})`;

          return (
            <div key={keyStr} style={{ marginBottom: "1rem" }}>
              <label style={{ display: "block" }}>
                <div>
                  {label}
                  {labelValue}
                </div>
                <input
                  type="range"
                  value={value}
                  min={axis.minValue}
                  max={axis.maxValue}
                  data-tag={axis.tag}
                  onChange={this.handleChange}
                />
              </label>
            </div>
          );
        })}
      </div>
    );
  }
}

VariableFontControls.propTypes = {
  fontKey: PropTypes.string.isRequired,
  font: PropTypes.shape({
    name: PropTypes.shape({
      en: PropTypes.string
    }),
    fvar: PropTypes.shape({
      axes: PropTypes.arrayOf(
        PropTypes.shape({
          name: PropTypes.shape({
            en: PropTypes.string
          })
        })
      ).isRequired
    }).isRequired
  })
};

export default VariableFontControls;
