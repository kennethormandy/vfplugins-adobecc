# Variable Font Plugins – Adobe Creative Cloud app extension starter

## Getting started

The following instructions are for getting started building your own plugin, based on this plugin. If you’re considering contributing directly to this starter plugin, please also see the [contributing guide](./.github/contributing.md).

- **[Install Node.js](https://nodejs.org/en/download/).** You’ll want the Latest <abbr title="Long Term Support">LTS</abbr> version, which is also set in the `.nvmrc` file for this project if you’re using nvm to manage multiple versions of Node.js on your system.

At some point, you’ll also want to install these debugging tools:

- **Install the [ExtendScript Toolkit](https://www.adobe.com/products/extendscript-toolkit.htmlESTK) or the [VSCode ExtendScript Debugger plugin](https://marketplace.visualstudio.com/items?itemName=Adobe.extendscript-debug).** If you’re on macOS 10.15 Catalina or later, [you won’t be able to install the ExtendScript Toolkit app](https://medium.com/adobetech/estk-and-macos-10-15-catalina-cbcc30300918). How to use the ExtendScript Toolkit will be explained later in this guide.
- **[Install the Adobe CEP cefclient](https://github.com/Adobe-CEP/CEP-Resources/tree/master/CEP_9.x).** This tool will help you debug the plugin’s user interface, and code written in the Node.js environment. Packages for macOS, Windows 32-bit, and Windows 64-bit in this repository folder. How to use it will be explained later in this guide.

### Clone the repository

Next, clone this repository.

```sh
# Clone the repository into a directory called test-plugin
git clone https://github.com/kennethormandy/vfplugins-adobecc your-project

# Change to the test-plugin directory
cd test-plugin
```

If you’re starting a new extension of your own, you’ll probably want it to have its own git history, so you can delete the `.git` folder, and reinitialize the git history with `git init`.

### Install dependencies

```
npm install
```

## Start developing

```
npm start
```

In progress.

- The Variable Font specific part of this plugin: the [CEP Variable Font String](https://github.com/kennethormandy/cep-vfstring) utility library, which helps you parse Creative Cloud font names into usable Variable Font data, and back again.
- Debugging the plugin UI
  - This Starter project uses React, but you aren’t required to. It’s just a web view, so you can do this part however you want
  - `localhost:1234` view the panel UI: this is important because it uses the same Chromium web view as Adobe Illustrator running CEP 9.0. If you ex. use a newer feature that wasn’t supported in that version of Chromium, it might show up correctly in your evergreen browser when you visit `localhost:1234`, but break in Illustrator itself for example. <!-- Don’t want to get into this yet here, but: A key example is Variable Fonts themselves, which are frustratingly not supported in this version of Chromium, so while you can write extensions with them, you can’t use them in the UI. -->
- Debugging the plugin Node.js environment
  - About how all the fonts are loaded
  - If your extension is only for one specific typeface, you may want to remove this entirely, or find only your font instead of finding all Variable Fonts
  - localhost:3004 Illustrator debugging output
- Debugging ExtendScript
  - What is ExtendScript, notes on the `.jsx` extension
  - Open cefclient, visit `localhost:3004` for Illustrator
  - You can open the ExtendScript Toolkit, or it should open for you when you log something with ExtendScript

## Exporting

<!-- TODO -->

## Contributing

[See the Contributing guide.](./.github/contributing.md)

## Background

<!-- TODO -->

## License

[Apache 2.0](./LICENSE.txt)
