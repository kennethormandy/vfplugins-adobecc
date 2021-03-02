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

// TODO This is set in three places, make it an environment variable?
// - package.json
// - src/shared.js
// - src/jsx/index.jsx.js
export const id = "com.vfplugins.vfplugins-adobecc";

const VariableFontControls = props => {
  const font = props.font;

  if (!font || !font.fvar || !font.fvar.axes || !(font.fvar.axes.length >= 1)) {
    return null;
  }

  return (
    <div>
      {font.fvar.axes.map((axis, index) => {
        let keyStr = `${axis.tag}_${index}`;
        let label = axis.name.en || axis.name[Object.keys(axis.name)[0]];
        let value = props.axes[axis.tag];
        if (!value && value !== 0) {
          return null;
        }

        let labelValue = ` (${value.toString()})`;

        // TODO Typically it will work for the step to be 1,
        // but InDesign always makes it 3 decimal places,
        // and some fonts like Skia need it to be less than 1.
        // This seems to work for everything as a default, but would
        // be better to dynamically calculate an appropraite step.
        let step = 1;

        let sharedProps = {
          value: value,
          min: axis.minValue,
          max: axis.maxValue,
          "data-tag": axis.tag,
          step: step,
          onChange: props.onChange
        };

        return (
          <div key={keyStr} style={{ marginBottom: "1rem" }}>
            <label style={{ display: "block" }}>
              <div>
                {label}
                {labelValue}
              </div>
              <input type="range" name={axis.tag} {...sharedProps} />
              <input type="number" name={axis.tag} {...sharedProps} />
            </label>
          </div>
        );
      })}
    </div>
  );
};

VariableFontControls.defaultProps = {
  axes: {}
};

VariableFontControls.propTypes = {
  axes: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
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
