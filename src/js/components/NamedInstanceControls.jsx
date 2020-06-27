import React from "react";

const NamedInstanceControls = props => {
  const font = props.font;

  let namedInstanceOptions = [];
  let namedInstanceStyleBlocks = [];

  if (
    !font ||
    !font.fvar ||
    !font.fvar.instances ||
    !font.fvar.instances.length >= 1
  ) {
    return null;
  }

  font.fvar.instances.forEach((instance, index) => {
    let keyStr = `instance_demo_${index}`;
    let instanceName = instance.name.en.split(" ").join("-");

    if (font.name.postScriptName && font.name.postScriptName.en) {
      let postScriptName = font.name.postScriptName.en;
      if (instanceName && instanceName !== "Regular") {
        postScriptName = `${postScriptName}_${instanceName}`;
      }

      let css = `
        @font-face {
          font-family: "${keyStr}";
          src: local('${postScriptName}');
        }`;

      namedInstanceStyleBlocks.push(
        <style key={`${keyStr}_style`}>{css}</style>
      );

      namedInstanceOptions.push(
        <option
          key={keyStr}
          value={index}
          style={{
            fontFamily: keyStr
          }}
        >
          {instanceName}
        </option>
      );
    }
  });

  return (
    <div>
      <label className="label">
        <strong className="label-text" onChange={e => {}}>
          Named Instances
        </strong>
        <select
          name={props.name}
          selected={props.selected}
          onChange={props.onChange}
        >
          {namedInstanceOptions}
        </select>
        {namedInstanceStyleBlocks}
      </label>
    </div>
  );
};

export default NamedInstanceControls;
