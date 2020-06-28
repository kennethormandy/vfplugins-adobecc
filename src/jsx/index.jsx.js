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

// InDesign
function getFontsInDesign() {
  let fonts = [];

  // InDesign gives us all Named Instances individually, not just all
  // the parent font families, so we want to skip over all the following
  // styles where the family is the same.
  let previousFontFamily = null;

  const ccFonts = app.fonts.everyItem().getElements();

  // InDesign is very slow (~1s per font) with forEach, but fast
  // with map, so we are using map and returning null for the objects
  // we want to skip over. This has been the fastest approach I’ve found.
  return ccFonts.map(function(font) {
    let isVariable = false;

    if (previousFontFamily !== font.fontFamily) {
      try {
        isVariable = typeof font.numDesignAxes !== "undefined";
      } catch (err) {
        // Isn’t Variable
        // alert(err)
        return null;
      }

      let obj = {
        adobeName: font.name,
        family: font.fontFamily,
        typename: "Font",
        numDesignAxes: font.numDesignAxes,
        designAxesName: font.designAxesName, // Ex. ['Weight', 'Width', 'Slant']
        designAxesRange: font.designAxesRange // Ex. [100, 900, 50, 115, 0, 12]

        // style and designAxesValues aren’t useful to
        // us, we’re collecting data about the parent family
        // style: font.fontStyleName // Ex. Light Narrow Italic
        // designAxesValues // Ex. [194.29, 100, 0]

        // fontType: font.fontType, // Ex. OPENTYPE_CFF
      };

      previousFontFamily = font.fontFamily;
      return obj;
    }

    return null;
  });

  return fonts;
}

function getFontsIllustrator() {
  let fonts = [];

  app.textFonts.forEach(function(textFont, index) {
    // Object.keys(textFont)
    let adobeName = textFont.toString();
    let isVariable = textFont.axisVector && textFont.axisVector.length >= 1;

    if (isVariable) {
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

      if (isVariable) {
        obj["axisVector"] = textFont.axisVector;
      }

      fonts.push(obj);
    }
  });

  return fonts;
}

function getFonts() {
  if (typeof app.textFonts !== "undefined") {
    return getFontsIllustrator();
  } else if (typeof app.fonts !== "undefined") {
    return getFontsInDesign();
  }
}

function getInfo() {
  return JSON.stringify({
    id,
    name: app.name,
    version: app.version,
    fonts: getFonts() || []
  });
}

// This approach is based on the project setup for
// https://github.com/fusepilot/parcel-plugin-cep
// https://github.com/fusepilot/parcel-plugin-cep-starter
$.global[id] = {
  setTextFont,
  getInfo
};
