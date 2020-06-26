const id = "com.vfplugins.vfplugins-adobecc";

function setTextFont(adobeFontName) {
  if (adobeFontName && app.selection && app.selection.length >= 1) {
    try {
      var newTextFont = app.textFonts.getFontByName(adobeFontName);
    } catch (err) {
      // Catches a strange error:
      // Error: an Illustrator error occurred: 1430996551 ('GFKU')
      // Seems possible it might be from an improperly built font, or
      // one where there is no `textFont.name`.
      // $.writeln("TextFont error");
      // $.writeln("err", err);
    }

    // This library is loaded into the ExtendScript environment
    // in the src/js/extendscript.js file, and then the library attaches
    // itself to the `$` global scope.
    // From here you might, ex. Parse the current Variable Font data,
    // while staying in the ExtendScript environment
    // var parsed = $.global.vfString.parse(newTextFont.toString());
    // $.writeln(JSON.stringify(parsed));

    if (newTextFont) {
      app.selection[0].textRange.characterAttributes.textFont = newTextFont;
    }
  }
}

function getInfo() {
  let fonts = [];

  app.textFonts.forEach(function(textFont, index) {
    // Object.keys(textFont)
    var adobeName = textFont.toString();

    var hasAxisVector = textFont.axisVector && textFont.axisVector.length >= 1;

    // This seems pretty reliable for whether or not
    // a  font in Adobe Illustrator is variable
    var isProbablyVariable = adobeName.indexOf("-") === -1;

    if (hasAxisVector) {
      let obj = {
        adobeName: adobeName,
        family: textFont.family,
        style: textFont.style,
        typename: textFont.typename // TextFont
        // The container in Illustrator, not applicable here
        // parent: textFont.parent
      };

      // Need to use try...catch here
      try {
        obj["name"] = textFont.name;
      } catch (err) {
        // Catches:
        // Error: an Illustrator error occurred: 1430996551 ('GFKU')
        // See above comment
      }

      if (hasAxisVector) {
        obj["axisVector"] = textFont.axisVector;
      }

      fonts.push(obj);
    }
  });

  return JSON.stringify({
    id,
    name: app.name,
    version: app.version,
    numFonts: app.textFonts.length,
    fonts: fonts
  });
}

// This approach is based on the project setup for
// https://github.com/fusepilot/parcel-plugin-cep
// https://github.com/fusepilot/parcel-plugin-cep-starter
$.global[id] = {
  setTextFont,
  getInfo
};
