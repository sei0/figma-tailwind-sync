"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
figma.showUI(__html__, { width: 480, height: 600 });
function pxToRem(px, base = 16) {
    const rem = px / base;
    return rem % 1 === 0 ? `${rem}rem` : `${rem.toFixed(4).replace(/\.?0+$/, "")}rem`;
}
function formatEm(em) {
    return em === 0 ? "0em" : `${em.toFixed(4).replace(/\.?0+$/, "")}em`;
}
function sanitizeName(name) {
    return name
        .toLowerCase()
        .replace(/\//g, "-")
        .replace(/\s+/g, "-")
        .replace(/[^a-z0-9-]/g, "");
}
function rgbaToOklch(r, g, b, a) {
    const toLinear = (c) => c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    const lr = toLinear(r);
    const lg = toLinear(g);
    const lb = toLinear(b);
    const l_ = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
    const m_ = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
    const s_ = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;
    const l = Math.cbrt(l_);
    const m = Math.cbrt(m_);
    const s = Math.cbrt(s_);
    const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
    const A = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
    const B = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
    const C = Math.sqrt(A * A + B * B);
    let H = Math.atan2(B, A) * 180 / Math.PI;
    if (H < 0)
        H += 360;
    const lPercent = (L * 100).toFixed(1);
    const cValue = C.toFixed(3);
    const hValue = H.toFixed(1);
    if (a < 1) {
        return `oklch(${lPercent}% ${cValue} ${hValue} / ${(a * 100).toFixed(0)}%)`;
    }
    return `oklch(${lPercent}% ${cValue} ${hValue})`;
}
function extractVariables(baseFontSize) {
    return __awaiter(this, void 0, void 0, function* () {
        const colors = new Map();
        const spacing = new Map();
        const radius = new Map();
        const other = new Map();
        const variables = yield figma.variables.getLocalVariablesAsync();
        const collections = yield figma.variables.getLocalVariableCollectionsAsync();
        const collectionNames = new Map();
        for (const col of collections) {
            collectionNames.set(col.id, col.name);
        }
        for (const variable of variables) {
            const name = sanitizeName(variable.name);
            const collectionName = collectionNames.get(variable.variableCollectionId) || "";
            const modeId = Object.keys(variable.valuesByMode)[0];
            const value = variable.valuesByMode[modeId];
            if (variable.resolvedType === "COLOR" && typeof value === "object" && "r" in value) {
                const rgba = value;
                const colorValue = rgbaToOklch(rgba.r, rgba.g, rgba.b, rgba.a);
                colors.set(name, colorValue);
            }
            else if (variable.resolvedType === "FLOAT" && typeof value === "number") {
                const lowerName = name.toLowerCase();
                const lowerCollection = collectionName.toLowerCase();
                if (lowerName.includes("radius") || lowerCollection.includes("radius")) {
                    radius.set(name, pxToRem(value, baseFontSize));
                }
                else if (lowerName.includes("spacing") || lowerName.includes("gap") || lowerCollection.includes("spacing")) {
                    spacing.set(name, pxToRem(value, baseFontSize));
                }
                else {
                    other.set(name, pxToRem(value, baseFontSize));
                }
            }
        }
        return { colors, spacing, radius, other };
    });
}
function generateVariablesCSS(result) {
    const lines = ["@theme {"];
    if (result.colors.size > 0) {
        for (const [key, value] of result.colors) {
            lines.push(`  --color-${key}: ${value};`);
        }
        lines.push("");
    }
    if (result.spacing.size > 0) {
        for (const [key, value] of result.spacing) {
            lines.push(`  --spacing-${key}: ${value};`);
        }
        lines.push("");
    }
    if (result.radius.size > 0) {
        for (const [key, value] of result.radius) {
            lines.push(`  --radius-${key}: ${value};`);
        }
        lines.push("");
    }
    if (result.other.size > 0) {
        for (const [key, value] of result.other) {
            lines.push(`  --${key}: ${value};`);
        }
        lines.push("");
    }
    lines.push("}");
    return lines.join("\n").replace(/\n\n\n+/g, "\n\n").replace(/\n\n}$/, "\n}");
}
function extractTextStyles() {
    const styles = figma.getLocalTextStyles();
    const result = [];
    for (const style of styles) {
        const fontFamily = style.fontName.family;
        const fontWeight = getFontWeight(style.fontName.style);
        const fontSize = style.fontSize;
        let lineHeight = null;
        const lh = style.lineHeight;
        if (lh.unit === "PIXELS") {
            lineHeight = lh.value;
        }
        else if (lh.unit === "PERCENT") {
            lineHeight = (fontSize * lh.value) / 100;
        }
        let letterSpacingEm = 0;
        const ls = style.letterSpacing;
        if (ls.unit === "PIXELS") {
            letterSpacingEm = ls.value / fontSize;
        }
        else if (ls.unit === "PERCENT") {
            letterSpacingEm = ls.value / 100;
        }
        result.push({
            name: style.name,
            fontFamily,
            fontWeight,
            fontSize,
            lineHeight,
            letterSpacingEm,
        });
    }
    return result;
}
function getFontWeight(styleName) {
    const lower = styleName.toLowerCase();
    if (lower.includes("thin"))
        return 100;
    if (lower.includes("extralight") || lower.includes("extra light"))
        return 200;
    if (lower.includes("light"))
        return 300;
    if (lower.includes("regular") || lower.includes("normal"))
        return 400;
    if (lower.includes("medium"))
        return 500;
    if (lower.includes("semibold") || lower.includes("semi bold"))
        return 600;
    if (lower.includes("bold") && !lower.includes("semi"))
        return 700;
    if (lower.includes("extrabold") || lower.includes("extra bold"))
        return 800;
    if (lower.includes("black") || lower.includes("heavy"))
        return 900;
    return 400;
}
function processStyles(styles, baseFontSize) {
    const fonts = new Map();
    const textStyles = [];
    const fontToStyles = new Map();
    const seenFonts = new Set();
    for (const style of styles) {
        const fontKey = sanitizeName(style.fontFamily);
        if (!seenFonts.has(style.fontFamily)) {
            seenFonts.add(style.fontFamily);
            fonts.set(fontKey, `"${style.fontFamily}", ui-sans-serif, system-ui, sans-serif`);
        }
        const styleName = sanitizeName(style.name);
        const existingStyles = fontToStyles.get(fontKey) || [];
        existingStyles.push(styleName);
        fontToStyles.set(fontKey, existingStyles);
        textStyles.push({
            name: styleName,
            fontKey,
            fontSize: pxToRem(style.fontSize, baseFontSize),
            lineHeight: style.lineHeight !== null ? pxToRem(style.lineHeight, baseFontSize) : null,
            letterSpacing: style.letterSpacingEm !== 0 ? formatEm(style.letterSpacingEm) : null,
            fontWeight: style.fontWeight,
        });
    }
    return { fonts, textStyles, fontToStyles };
}
function generateCSS(result) {
    const lines = ["@theme {"];
    if (result.fonts.size > 0) {
        for (const [key, value] of result.fonts) {
            lines.push(`  --font-${key}: ${value};`);
        }
        lines.push("");
    }
    for (const style of result.textStyles) {
        lines.push(`  --text-${style.name}: ${style.fontSize};`);
        if (style.lineHeight) {
            lines.push(`  --text-${style.name}--line-height: ${style.lineHeight};`);
        }
        if (style.letterSpacing) {
            lines.push(`  --text-${style.name}--letter-spacing: ${style.letterSpacing};`);
        }
        lines.push(`  --text-${style.name}--font-weight: ${style.fontWeight};`);
        lines.push("");
    }
    lines.push("}");
    if (result.fontToStyles.size > 0) {
        lines.push("");
        for (const [fontKey, styleNames] of result.fontToStyles) {
            const selectors = styleNames.map(name => `.text-${name}`).join(",\n");
            lines.push(`${selectors} {`);
            lines.push(`  font-family: var(--font-${fontKey});`);
            lines.push("}");
            lines.push("");
        }
    }
    return lines.join("\n").replace(/\n\n\n+/g, "\n\n").replace(/\n\n$/g, "\n");
}
function exportTextStyles(baseFontSize) {
    const styles = extractTextStyles();
    if (styles.length === 0) {
        figma.ui.postMessage({
            type: "no-styles",
        });
        return;
    }
    const result = processStyles(styles, baseFontSize);
    const css = generateCSS(result);
    figma.ui.postMessage({
        type: "export-complete",
        css,
        styleCount: styles.length,
        exportType: "text-styles",
    });
}
function exportVariables(baseFontSize) {
    return __awaiter(this, void 0, void 0, function* () {
        const result = yield extractVariables(baseFontSize);
        const totalCount = result.colors.size + result.spacing.size + result.radius.size + result.other.size;
        if (totalCount === 0) {
            figma.ui.postMessage({
                type: "no-variables",
            });
            return;
        }
        const css = generateVariablesCSS(result);
        figma.ui.postMessage({
            type: "export-complete",
            css,
            styleCount: totalCount,
            exportType: "variables",
        });
    });
}
function exportAll(baseFontSize) {
    return __awaiter(this, void 0, void 0, function* () {
        const textStyles = extractTextStyles();
        const variables = yield extractVariables(baseFontSize);
        const textResult = processStyles(textStyles, baseFontSize);
        const textCSS = generateCSS(textResult);
        const variablesCSS = generateVariablesCSS(variables);
        const totalCount = textStyles.length + variables.colors.size + variables.spacing.size + variables.radius.size + variables.other.size;
        if (totalCount === 0) {
            figma.ui.postMessage({
                type: "no-styles",
            });
            return;
        }
        const cleanedCSS = mergeThemeBlocks(variablesCSS, textCSS);
        figma.ui.postMessage({
            type: "export-complete",
            css: cleanedCSS,
            styleCount: totalCount,
            exportType: "all",
        });
    });
}
function mergeThemeBlocks(variablesCSS, textCSS) {
    var _a, _b, _c;
    const varContent = ((_a = variablesCSS.match(/@theme \{([\s\S]*?)\}/)) === null || _a === void 0 ? void 0 : _a[1]) || "";
    const textThemeMatch = textCSS.match(/@theme \{([\s\S]*?)\}/);
    const textContent = (textThemeMatch === null || textThemeMatch === void 0 ? void 0 : textThemeMatch[1]) || "";
    const matchIndex = (_b = textThemeMatch === null || textThemeMatch === void 0 ? void 0 : textThemeMatch.index) !== null && _b !== void 0 ? _b : 0;
    const matchLength = (_c = textThemeMatch === null || textThemeMatch === void 0 ? void 0 : textThemeMatch[0].length) !== null && _c !== void 0 ? _c : 0;
    const fontFamilyRules = textCSS.slice(matchIndex + matchLength).trim();
    const merged = `@theme {${varContent}${textContent}}\n\n${fontFamilyRules}`;
    return merged.replace(/\n\n\n+/g, "\n\n").replace(/\n\n}/, "\n}").trim() + "\n";
}
function remToPx(rem, base) {
    const value = parseFloat(rem.replace("rem", ""));
    return value * base;
}
function emToPx(em, fontSize) {
    const value = parseFloat(em.replace("em", ""));
    return value * fontSize;
}
function parseThemeCSS(css, baseFontSize) {
    var _a;
    const textStyles = [];
    const variables = [];
    const fonts = new Map();
    const textStyleMap = new Map();
    const themeMatch = css.match(/@theme\s*\{([\s\S]*?)\}/);
    if (!themeMatch)
        return { textStyles, variables, fonts };
    const themeContent = themeMatch[1];
    const lines = themeContent.split("\n");
    for (const line of lines) {
        const match = line.match(/--([^:]+):\s*([^;]+);/);
        if (!match)
            continue;
        const [, key, value] = match;
        const trimmedKey = key.trim();
        const trimmedValue = value.trim();
        if (trimmedKey.startsWith("font-") && !trimmedKey.includes("weight")) {
            const fontKey = trimmedKey.replace("font-", "");
            const fontFamily = ((_a = trimmedValue.match(/"([^"]+)"/)) === null || _a === void 0 ? void 0 : _a[1]) || trimmedValue.split(",")[0].trim();
            fonts.set(fontKey, fontFamily);
        }
        else if (trimmedKey.startsWith("text-")) {
            const parts = trimmedKey.replace("text-", "").split("--");
            const styleName = parts[0];
            const property = parts[1] || "fontSize";
            if (!textStyleMap.has(styleName)) {
                textStyleMap.set(styleName, { name: styleName });
            }
            const style = textStyleMap.get(styleName);
            if (property === "fontSize" || parts.length === 1) {
                style.fontSize = remToPx(trimmedValue, baseFontSize);
            }
            else if (property === "line-height") {
                style.lineHeight = remToPx(trimmedValue, baseFontSize);
            }
            else if (property === "letter-spacing") {
                const fontSize = style.fontSize || 16;
                style.letterSpacing = emToPx(trimmedValue, fontSize);
            }
            else if (property === "font-weight") {
                style.fontWeight = parseInt(trimmedValue, 10);
            }
        }
        else if (trimmedKey.startsWith("color-")) {
            variables.push({ name: trimmedKey.replace("color-", ""), value: trimmedValue, type: "color" });
        }
        else if (trimmedKey.startsWith("spacing-")) {
            variables.push({ name: trimmedKey.replace("spacing-", ""), value: trimmedValue, type: "spacing" });
        }
        else if (trimmedKey.startsWith("radius-")) {
            variables.push({ name: trimmedKey.replace("radius-", ""), value: trimmedValue, type: "radius" });
        }
    }
    const fontFamilyRules = css.match(/\.text-([a-z0-9-]+)[^{]*\{[^}]*font-family:\s*var\(--font-([^)]+)\)/g) || [];
    const styleFontMap = new Map();
    for (const rule of fontFamilyRules) {
        const styleMatch = rule.match(/\.text-([a-z0-9-]+)/);
        const fontMatch = rule.match(/--font-([^)]+)/);
        if (styleMatch && fontMatch) {
            styleFontMap.set(styleMatch[1], fontMatch[1]);
        }
    }
    for (const [name, style] of textStyleMap) {
        if (style.fontSize) {
            const fontKey = styleFontMap.get(name);
            const fontFamily = fontKey ? fonts.get(fontKey) || null : null;
            textStyles.push({
                name,
                fontSize: style.fontSize,
                lineHeight: style.lineHeight || null,
                letterSpacing: style.letterSpacing || null,
                fontWeight: style.fontWeight || 400,
                fontFamily,
            });
        }
    }
    return { textStyles, variables, fonts };
}
function getFontStyleName(weight) {
    const names = {
        100: "Thin",
        200: "ExtraLight",
        300: "Light",
        400: "Regular",
        500: "Medium",
        600: "SemiBold",
        700: "Bold",
        800: "ExtraBold",
        900: "Black",
    };
    return names[weight] || "Regular";
}
function cssNameToFigmaName(cssName) {
    return cssName
        .split("-")
        .map((part, i) => i === 0 ? part.charAt(0).toUpperCase() + part.slice(1) : part.charAt(0).toUpperCase() + part.slice(1))
        .join("/");
}
function importTextStyles(css, baseFontSize) {
    return __awaiter(this, void 0, void 0, function* () {
        const { textStyles, fonts } = parseThemeCSS(css, baseFontSize);
        if (textStyles.length === 0) {
            figma.ui.postMessage({ type: "import-error", message: "No text styles found in CSS" });
            return;
        }
        let created = 0;
        let failed = 0;
        const errors = [];
        for (const style of textStyles) {
            try {
                const fontFamily = style.fontFamily || "Inter";
                const fontStyle = getFontStyleName(style.fontWeight);
                yield figma.loadFontAsync({ family: fontFamily, style: fontStyle });
                const textStyle = figma.createTextStyle();
                textStyle.name = cssNameToFigmaName(style.name);
                textStyle.fontSize = style.fontSize;
                textStyle.fontName = { family: fontFamily, style: fontStyle };
                if (style.lineHeight !== null) {
                    textStyle.lineHeight = { value: style.lineHeight, unit: "PIXELS" };
                }
                if (style.letterSpacing !== null) {
                    textStyle.letterSpacing = { value: style.letterSpacing, unit: "PIXELS" };
                }
                created++;
            }
            catch (e) {
                failed++;
                errors.push(`${style.name}: ${e instanceof Error ? e.message : "Unknown error"}`);
            }
        }
        figma.ui.postMessage({
            type: "import-complete",
            created,
            failed,
            errors: errors.slice(0, 5),
            importType: "text-styles",
        });
    });
}
function importVariables(css, baseFontSize) {
    return __awaiter(this, void 0, void 0, function* () {
        const { variables } = parseThemeCSS(css, baseFontSize);
        if (variables.length === 0) {
            figma.ui.postMessage({ type: "import-error", message: "No variables found in CSS" });
            return;
        }
        let created = 0;
        let failed = 0;
        const errors = [];
        const colorVars = variables.filter(v => v.type === "color");
        const spacingVars = variables.filter(v => v.type === "spacing");
        const radiusVars = variables.filter(v => v.type === "radius");
        try {
            if (colorVars.length > 0) {
                const colorCollection = figma.variables.createVariableCollection("Colors");
                for (const v of colorVars) {
                    try {
                        const variable = figma.variables.createVariable(v.name, colorCollection, "COLOR");
                        const rgba = parseColor(v.value);
                        if (rgba) {
                            variable.setValueForMode(colorCollection.modes[0].modeId, rgba);
                            created++;
                        }
                    }
                    catch (e) {
                        failed++;
                        errors.push(`${v.name}: ${e instanceof Error ? e.message : "Unknown error"}`);
                    }
                }
            }
            if (spacingVars.length > 0) {
                const spacingCollection = figma.variables.createVariableCollection("Spacing");
                for (const v of spacingVars) {
                    try {
                        const variable = figma.variables.createVariable(v.name, spacingCollection, "FLOAT");
                        const px = remToPx(v.value, baseFontSize);
                        variable.setValueForMode(spacingCollection.modes[0].modeId, px);
                        created++;
                    }
                    catch (e) {
                        failed++;
                        errors.push(`${v.name}: ${e instanceof Error ? e.message : "Unknown error"}`);
                    }
                }
            }
            if (radiusVars.length > 0) {
                const radiusCollection = figma.variables.createVariableCollection("Radius");
                for (const v of radiusVars) {
                    try {
                        const variable = figma.variables.createVariable(v.name, radiusCollection, "FLOAT");
                        const px = remToPx(v.value, baseFontSize);
                        variable.setValueForMode(radiusCollection.modes[0].modeId, px);
                        created++;
                    }
                    catch (e) {
                        failed++;
                        errors.push(`${v.name}: ${e instanceof Error ? e.message : "Unknown error"}`);
                    }
                }
            }
        }
        catch (e) {
            figma.ui.postMessage({ type: "import-error", message: e instanceof Error ? e.message : "Unknown error" });
            return;
        }
        figma.ui.postMessage({
            type: "import-complete",
            created,
            failed,
            errors: errors.slice(0, 5),
            importType: "variables",
        });
    });
}
function parseColor(value) {
    const oklchMatch = value.match(/oklch\(([^)]+)\)/);
    if (oklchMatch) {
        const parts = oklchMatch[1].split(/[\s\/]+/);
        const L = parseFloat(parts[0]) / 100;
        const C = parseFloat(parts[1]);
        const H = parseFloat(parts[2]) * Math.PI / 180;
        const a = parts[3] ? parseFloat(parts[3]) / 100 : 1;
        const A = C * Math.cos(H);
        const B = C * Math.sin(H);
        const l = L + 0.3963377774 * A + 0.2158037573 * B;
        const m = L - 0.1055613458 * A - 0.0638541728 * B;
        const s = L - 0.0894841775 * A - 1.2914855480 * B;
        const l3 = l * l * l;
        const m3 = m * m * m;
        const s3 = s * s * s;
        let r = 4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
        let g = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
        let b = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3;
        const toGamma = (c) => c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
        r = Math.max(0, Math.min(1, toGamma(r)));
        g = Math.max(0, Math.min(1, toGamma(g)));
        b = Math.max(0, Math.min(1, toGamma(b)));
        return { r, g, b, a };
    }
    const hexMatch = value.match(/#([0-9a-fA-F]{6,8})/);
    if (hexMatch) {
        const hex = hexMatch[1];
        const r = parseInt(hex.slice(0, 2), 16) / 255;
        const g = parseInt(hex.slice(2, 4), 16) / 255;
        const b = parseInt(hex.slice(4, 6), 16) / 255;
        const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
        return { r, g, b, a };
    }
    return null;
}
function importAll(css, baseFontSize) {
    return __awaiter(this, void 0, void 0, function* () {
        const { textStyles, variables } = parseThemeCSS(css, baseFontSize);
        let totalCreated = 0;
        let totalFailed = 0;
        const allErrors = [];
        if (textStyles.length > 0) {
            yield importTextStyles(css, baseFontSize);
        }
        if (variables.length > 0) {
            yield importVariables(css, baseFontSize);
        }
        if (textStyles.length === 0 && variables.length === 0) {
            figma.ui.postMessage({ type: "import-error", message: "No styles or variables found in CSS" });
        }
    });
}
figma.ui.onmessage = (msg) => {
    const baseFontSize = msg.baseFontSize || 16;
    if (msg.type === "export") {
        const exportType = msg.exportType || "all";
        if (exportType === "text-styles") {
            exportTextStyles(baseFontSize);
        }
        else if (exportType === "variables") {
            exportVariables(baseFontSize);
        }
        else {
            exportAll(baseFontSize);
        }
    }
    else if (msg.type === "import" && msg.css) {
        const importType = msg.importType || "all";
        if (importType === "text-styles") {
            importTextStyles(msg.css, baseFontSize);
        }
        else if (importType === "variables") {
            importVariables(msg.css, baseFontSize);
        }
        else {
            importAll(msg.css, baseFontSize);
        }
    }
};
exportAll(16);
