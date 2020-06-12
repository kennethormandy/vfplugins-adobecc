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

import {
  inCEPEnvironment,
  loadExtendscript,
  evalExtendscript,
  getHostEnvironment
} from "cep-interface";

if (inCEPEnvironment()) {
  // TODO Check this path is still found correctly on Windows,
  // as we aren’t using a Parcel manifest, and loadExtendscript already
  // seems to do some path resolution
  loadExtendscript("node_modules/cep-vfstring/index.js");

  // Load main ExtendScript file
  loadExtendscript("index.jsx.js");
}
