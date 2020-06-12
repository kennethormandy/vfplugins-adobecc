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

const path = window.cep_node.require("path");
const opentype = window.cep_node.require("opentype.js");
const getSystemFonts = window.cep_node.require("get-system-fonts");

export async function getVariableFontData() {
  const files = await getSystemFonts();
  let result = {};
  let tempLimit = files.length; // For testing

  files.forEach((filePath, index) => {
    let filePathSplit = filePath.split(path.sep);
    let filename = filePathSplit[filePathSplit.length - 1];
    let probablyNotVariable =
      filename.includes("-") && !filename.toLowerCase().includes("var");

    if (
      !probablyNotVariable &&
      (filename.includes(".otf") || filename.includes(".ttf")) &&
      tempLimit >= index
    ) {
      let font = null;
      try {
        font = opentype.loadSync(filePath);
      } catch (err) {
        console.warn(`Err: ${filename}`, err);
      }

      // Skipping fonts with missing name or fvar tables
      if (font && font.tables && font.tables.name && font.tables.fvar) {
        let name = font.tables.name;

        let key =
          name.preferredFamily && name.preferredFamily.en
            ? name.preferredFamily.en
            : name.fontFamily.en;

        if (!name.preferredFamily || !name.preferredFamily.en) {
          console.warn(font.tables);
        }

        // This would overwrite cases where the
        // preferred family name is the same.
        result[key] = {
          name: name,
          fvar: font.tables.fvar || undefined,
        };
      } else {
        // console.log(`Skip: ${filename}`);
      }
    }
  });

  return result;
}
