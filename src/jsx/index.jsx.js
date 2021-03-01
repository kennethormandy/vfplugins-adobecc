const id = "com.vfplugins.vfplugins-adobecc";

function setTextFontIllustrator(selectionParent, adobeName) {
  try {
    var newTextFont = app.textFonts.getFontByName(adobeName);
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
    selectionParent.textRange.characterAttributes.textFont = newTextFont;
  }
}

function setTextFontInDesign(selectionParent, adobeName, fallback) {
  try {
    // You have to do this, even if you set the appliedFont using a string
    let font = app.fonts.item(adobeName);
    let getFont = font.getElements();
    var fontType = font.fontType.toString();

    // Wrong format
    // For OPENTYPE_TT and OPENTYPE_CFF
    // Already fixed:
    // `Weight-801.000` not `801.000wght`
    // Not fixed: default values are replaced with Named Instances
    // `Narrow Black Width-501.000` not `Weight-800.000 Width-501.000`
    if (
      typeof fallback !== "undefined" &&
      fallback !== "" &&
      typeof fontType !== "undefined" &&
      (fontType === "OPENTYPE_TT" || fontType === "OPENTYPE_CFF")
    ) {
      font = app.fonts.item(fallback);
      getFont = font.getElements();
    }

    // Handle ex. `400wght` needing to be `Regular` to match named instance
    // Still need to handle this for min and max values
    selectionParent.parentStory.appliedFont =
      font.fontFamily + String.fromCharCode(9) + font.fontStyleName;
  } catch (err) {
    if (
      err &&
      err.message ===
        "Error: The requested scripting property is unavailable for the font."
    ) {
      // Font hasn’t been used in document yet
      let tempName = adobeName.split("	")[0];

      // itemByName returns an array
      let tempFont = app.fonts.itemByName(tempName).getElements()[0];
      if (tempFont.name) {
        setTextFontInDesign(selectionParent, tempFont.name, fallback);
      }
      //  else {
      //   tempFont = app.fonts.itemByName(tempName + String.fromCharCode(9) + "Regular").getElements()[0];
      //   if (tempFont.name) {
      //     setTextFontInDesign(selectionParent, tempFont.name, fallback);
      //   }
      // }
    }
  }
}

function setTextFont(adobeName, fallback) {
  if (adobeName && app.selection && app.selection.length >= 1) {
    if (typeof app.textFonts !== "undefined") {
      setTextFontIllustrator(app.selection[0], adobeName);
    } else if (typeof app.fonts !== "undefined") {
      setTextFontInDesign(app.selection[0], adobeName, fallback);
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
        typename: "Font", // As opposed to TextFont in Illustrator
        numDesignAxes: font.numDesignAxes,
        designAxesName: font.designAxesName, // Ex. ['Weight', 'Width', 'Slant']
        designAxesRange: font.designAxesRange, // Ex. [100, 900, 50, 115, 0, 12]

        // Ex. OPENTYPE_CFF, OPENTYPE_TT, or TRUETYPE
        // We need this, because InDesign expects different formatting depending
        fontType: font.fontType.toString()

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
