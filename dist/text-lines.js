// Name: Text Lines
// ID: kubohiroyatextlines
// Description: Count, read, and split text by lines in TurboWarp.
// By: Hiroya Kubo
// License: MPL-2.0
// Version: 0.8.6
// Package: @kubohiroya/turbowarp-text-lines
// Repository: https://github.com/kubohiroya/turbowarp-text-lines

(function (Scratch) {
  'use strict';

//#region src/config.ts
var extensionConfig = {
	id: "kubohiroyatextlines",
	slug: "text-lines",
	name: "Text Lines",
	description: "Count, read, and split text by lines in TurboWarp.",
	author: "Hiroya Kubo",
	license: "MPL-2.0",
	unsandboxed: true,
	docsURI: "https://kubohiroya.github.io/turbowarp-text-lines/",
	color1: "#5B80A5",
	blockIconURI: `data:image/svg+xml,${encodeURIComponent("<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 48 48\"><g fill=\"#4C97FF\"><circle cx=\"11\" cy=\"16\" r=\"2.6\"/><circle cx=\"11\" cy=\"24\" r=\"2.6\"/><circle cx=\"11\" cy=\"32\" r=\"2.6\"/></g><path d=\"M19 16h20M19 24h20M19 32h13\" fill=\"none\" stroke=\"#59C059\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>")}`
};
//#endregion
//#region node_modules/.pnpm/@kubohiroya+turbowarp-extension-data-editor@0.13.12_react@18.3.1/node_modules/@kubohiroya/turbowarp-extension-data-editor/dist/fixed-input-schema.js
var numberToken = /^-?(?:0|[1-9][0-9]*)(?:\.[0-9]+)?(?:[eE][+-]?[0-9]+)?$/u;
var invalidNumber = Object.freeze({
	kind: "invalid",
	code: "fixed-number-input-invalid"
});
/**
* Parse a NEW numeric draft according to NP-finite-new-input-v1.
* Never apply this to opening/no-op raw values or use it as an owner validator.
* Keep the validated token so negative zero, precision and exponent spelling survive.
*/
function parseFixedNumberInput(input) {
	if (typeof input === "number") {
		if (!Number.isFinite(input)) return invalidNumber;
		return Object.freeze({
			kind: "valid",
			token: Object.is(input, -0) ? "-0" : String(input),
			value: input
		});
	}
	if (typeof input !== "string") return invalidNumber;
	const token = input.trim();
	if (!numberToken.test(token)) return invalidNumber;
	const value = Number(token);
	return Number.isFinite(value) ? Object.freeze({
		kind: "valid",
		token,
		value
	}) : invalidNumber;
}
//#endregion
//#region node_modules/.pnpm/@kubohiroya+turbowarp-extension-data-editor@0.13.12_react@18.3.1/node_modules/@kubohiroya/turbowarp-extension-data-editor/dist/fixed-input-bindings.js
/** Reads a saved number. Spellings such as `001` are projections only; blank and nonfinite text throws. */
function readFixedNumber(value) {
	if (typeof value !== "string" && typeof value !== "number" || typeof value === "string" && value.trim() === "") throw new TypeError("Invalid numeric projection.");
	const number = Number(value);
	if (!Number.isFinite(number)) throw new TypeError("Invalid numeric projection.");
	return number;
}
var validateCandidate = ({ argument, validate }, accepts) => (candidate, _context, snapshot) => {
	try {
		if (accepts(candidate) && (!validate || validate(candidate, snapshot))) return [];
	} catch (_a) {}
	return [{
		path: argument,
		message: "Check this value before saving."
	}];
};
var labelled = ({ label, help }) => ({
	...label === void 0 ? {} : { label },
	...help === void 0 ? {} : { help }
});
/** A number input: old spellings are shown, and only a strict new number is written. */
function fixedNumberBinding(options) {
	return {
		argument: options.argument,
		schemaBundle: options.schemaBundle,
		control: {
			kind: "number",
			...labelled(options)
		},
		read: readFixedNumber,
		encode(value) {
			const parsed = parseFixedNumberInput(value);
			if (parsed.kind !== "valid") throw new TypeError("Invalid new number.");
			return parsed.token;
		},
		validateCandidate: validateCandidate(options, (candidate) => {
			readFixedNumber(candidate);
			return true;
		})
	};
}
//#endregion
//#region node_modules/.pnpm/@kubohiroya+turbowarp-extension-data-editor@0.13.12_react@18.3.1/node_modules/@kubohiroya/turbowarp-extension-data-editor/dist/block-editor-registration.js
var methods = {
	fixedInputs: "registerFixedInputEditor",
	schemaBundles: "registerSchemaBundle",
	sourceEditors: "registerSourceEditor"
};
/** Registers at once, and again for each project until disposed. Kinds that the GUI lacks are left out. */
function startRegistration(scratch, runtime, definitions) {
	const { gui = {} } = scratch || {};
	const api = gui.blockEditors;
	if (!api || api.apiVersion !== 1) return void 0;
	const kinds = Object.keys(methods).filter((kind) => definitions[kind] && typeof api[methods[kind]] === "function");
	if (!kinds.length) return void 0;
	const events = runtime || {};
	const removers = [];
	let registered = false;
	let disposed = false;
	let between = false;
	const release = () => {
		registered = false;
		for (const remove of removers.splice(0).reverse()) remove();
	};
	const read = () => kinds.map((kind) => [methods[kind], definitions[kind]()]);
	const add = (groups) => {
		registered = true;
		try {
			for (const [method, group] of groups) for (const definition of group) {
				const remove = api[method](definition);
				if (typeof remove !== "function") throw new TypeError("Invalid block editor registration disposer.");
				removers.push(remove);
			}
		} catch (error) {
			release();
			throw error;
		}
	};
	const register = () => {
		if (!disposed && !registered) add(read());
	};
	const refresh = () => {
		if (disposed || between) return;
		const groups = read();
		release();
		add(groups);
	};
	const restore = () => {
		between = false;
		try {
			register();
		} catch (error) {
			console.error("Block editors were not registered again:", error);
		}
	};
	const suspend = () => {
		between = true;
		release();
	};
	const dispose = () => {
		if (disposed) return;
		disposed = true;
		if (events.off) {
			events.off("RUNTIME_DISPOSED", suspend);
			events.off("PROJECT_LOADED", restore);
		}
		release();
	};
	try {
		register();
		if (events.on) {
			events.on("RUNTIME_DISPOSED", suspend);
			events.on("PROJECT_LOADED", restore);
		}
	} catch (error) {
		dispose();
		throw error;
	}
	return {
		register,
		refresh,
		betweenProjects: () => between,
		dispose
	};
}
//#endregion
//#region node_modules/.pnpm/@kubohiroya+turbowarp-extension-data-editor@0.13.12_react@18.3.1/node_modules/@kubohiroya/turbowarp-extension-data-editor/dist/fixed-input-owner.js
/**
* For an extension whose blocks change: call `ensure` from each `getInfo`. It registers again only
* when the blocks or the GUI changed, or when the editors are not registered now.
*/
function createFixedInputRegistration(scratch, definitions, { waitForProject = false } = {}) {
	const host = scratch || {};
	let current;
	let activeApi;
	let activeEditors = "";
	let disposed = false;
	const stop = () => {
		const previous = current;
		current = void 0;
		if (previous) previous.dispose();
	};
	return {
		ensure(opcodes) {
			if (disposed) return;
			const visible = definitions().filter((definition) => definition.opcodes.every((opcode) => opcodes.includes(opcode)));
			const { gui = {}, vm = {} } = host;
			const editors = visible.map(({ editorId }) => editorId).join("\n");
			if (current && gui.blockEditors === activeApi && editors === activeEditors) {
				if (!waitForProject || !current.betweenProjects()) current.register();
				return;
			}
			stop();
			if (!visible.length) return;
			activeApi = gui.blockEditors;
			activeEditors = editors;
			current = startRegistration(scratch, vm.runtime, { fixedInputs: () => visible });
		},
		dispose() {
			disposed = true;
			stop();
		}
	};
}
var block_editor_fixed_inputs_schema_default = {
	$schema: "https://json-schema.org/draft/2020-12/schema",
	$id: "https://kubohiroya.github.io/turbowarp-text-lines/schemas/block-editor-fixed-inputs.schema.json",
	$defs: { "lineAt": {
		"type": "object",
		"properties": { "LINE": { "type": "number" } },
		"required": ["LINE"],
		"additionalProperties": true
	} }
};
//#endregion
//#region src/fixed-input-schema.ts
var repository$1 = "turbowarp-text-lines";
/** The owner JSON document is canonical; this selects a primitive field fragment. */
function fixedInputBundle(opcode, argument) {
	const source = {
		repository: repository$1,
		path: "schemas/block-editor-fixed-inputs.schema.json",
		symbol: `#/$defs/${opcode}/properties/${argument}`
	};
	const blocks = block_editor_fixed_inputs_schema_default.$defs;
	return {
		identity: {
			ownerId: repository$1,
			contractId: opcode,
			revision: "fixed-inputs-v1",
			variantId: argument
		},
		dialect: "2020-12",
		root: {
			retrievalUri: block_editor_fixed_inputs_schema_default.$id,
			document: blocks[opcode].properties[argument],
			artifact: {
				role: "canonical-schema",
				source
			}
		},
		resources: [],
		provenance: {
			canonicalSources: [source, {
				repository: repository$1,
				path: "src/extension.ts",
				symbol: opcode
			}],
			generatedFiles: [],
			referenceSchemas: [],
			generationSources: []
		}
	};
}
//#endregion
//#region src/fixed-input-editors.ts
var extensionId = "kubohiroyatextlines";
var repository = "turbowarp-text-lines";
var number = (opcode, argument) => fixedNumberBinding({
	argument,
	schemaBundle: fixedInputBundle(opcode, argument)
});
var editor = (opcode, bindings) => ({
	apiVersion: 1,
	extensionId,
	editorId: `${opcode}-fixed-inputs`,
	opcodes: [`${extensionId}_${opcode}`],
	contractId: `${repository}/${opcode}`,
	contractRevision: "fixed-inputs-v1",
	bindings,
	validationContext: () => ({
		consumerId: repository,
		nowMs: 0,
		settings: null
	})
});
var fixedInputEditors = [editor("lineAt", [number("lineAt", "LINE")])];
var fixedInputRegistration = (scratch) => createFixedInputRegistration(scratch, () => fixedInputEditors, { waitForProject: true });
var block_definitions_default = {
	extensionName: "Text Lines",
	blocks: [
		{
			"opcode": "lineCount",
			"blockType": "REPORTER",
			"text": "number of lines in [TEXT]",
			"description": "Returns the number of lines in the supplied text.",
			"arguments": { "TEXT": {
				"type": "STRING",
				"defaultValue": "first line\nsecond line"
			} }
		},
		{
			"opcode": "lineAt",
			"blockType": "REPORTER",
			"text": "line [LINE] of [TEXT]",
			"description": "Returns one line using a one-based line number. Invalid line numbers return an empty string.",
			"arguments": {
				"TEXT": {
					"type": "STRING",
					"defaultValue": "first line\nsecond line"
				},
				"LINE": {
					"type": "NUMBER",
					"defaultValue": 1
				}
			}
		},
		{
			"opcode": "linesJson",
			"blockType": "REPORTER",
			"text": "lines of [TEXT] as JSON",
			"description": "Returns every line as a JSON array of strings, with as many items as the line count.",
			"arguments": { "TEXT": {
				"type": "STRING",
				"defaultValue": "first line\nsecond line"
			} }
		},
		{
			"opcode": "writeLinesToList",
			"blockType": "COMMAND",
			"text": "put lines of [TEXT] into list [LIST]",
			"description": "Replaces the contents of the named Scratch list with the lines of the supplied text.",
			"arguments": {
				"TEXT": {
					"type": "STRING",
					"defaultValue": "first line\nsecond line"
				},
				"LIST": {
					"type": "STRING",
					"menu": "LIST_MENU"
				}
			}
		}
	],
	menus: { "LIST_MENU": { "acceptReporters": true } }
};
//#endregion
//#region \0@oxc-project+runtime@0.148.0/helpers/esm/typeof.js
function _typeof(o) {
	"@babel/helpers - typeof";
	return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o) {
		return typeof o;
	} : function(o) {
		return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o;
	}, _typeof(o);
}
//#endregion
//#region \0@oxc-project+runtime@0.148.0/helpers/esm/toPrimitive.js
function toPrimitive(t, r) {
	if ("object" != _typeof(t) || !t) return t;
	var e = t[Symbol.toPrimitive];
	if (void 0 !== e) {
		var i = e.call(t, r || "default");
		if ("object" != _typeof(i)) return i;
		throw new TypeError("@@toPrimitive must return a primitive value.");
	}
	return ("string" === r ? String : Number)(t);
}
//#endregion
//#region \0@oxc-project+runtime@0.148.0/helpers/esm/toPropertyKey.js
function toPropertyKey(t) {
	var i = toPrimitive(t, "string");
	return "symbol" == _typeof(i) ? i : i + "";
}
//#endregion
//#region \0@oxc-project+runtime@0.148.0/helpers/esm/defineProperty.js
function _defineProperty(e, r, t) {
	return (r = toPropertyKey(r)) in e ? Object.defineProperty(e, r, {
		value: t,
		enumerable: !0,
		configurable: !0,
		writable: !0
	}) : e[r] = t, e;
}
//#endregion
//#region src/extension.ts
var BLOCK_ICON_URI = extensionConfig.blockIconURI;
var blockDefinitions = block_definitions_default.blocks;
var TextLinesExtension = class {
	constructor() {
		_defineProperty(this, "fixedInputs", fixedInputRegistration(typeof Scratch === "undefined" ? void 0 : Scratch));
	}
	dispose() {
		this.fixedInputs.dispose();
	}
	getInfo() {
		this.fixedInputs.ensure(blockDefinitions.map((block) => `${extensionConfig.id}_${block.opcode}`));
		const translate = Scratch.translate;
		return {
			id: extensionConfig.id,
			name: translate(block_definitions_default.extensionName),
			docsURI: extensionConfig.docsURI,
			blockIconURI: BLOCK_ICON_URI,
			color1: extensionConfig.color1,
			blocks: blockDefinitions.map((block) => this.toScratchBlock(block)),
			menus: { LIST_MENU: {
				...block_definitions_default.menus.LIST_MENU,
				items: "getLists"
			} }
		};
	}
	getLists() {
		const stage = Scratch.vm.runtime.getTargetForStage();
		const editingTarget = Scratch.vm.editingTarget;
		const lists = [...stage ? Object.values(stage.variables) : [], ...editingTarget && editingTarget !== stage ? Object.values(editingTarget.variables) : []].filter((variable) => variable.type === "list");
		if (lists.length === 0) return [""];
		return lists.map((list) => ({
			text: list.name,
			value: list.id
		}));
	}
	lineCount(args) {
		return splitLines(Scratch.Cast.toString(args.TEXT)).length;
	}
	lineAt(args) {
		const lines = splitLines(Scratch.Cast.toString(args.TEXT));
		const line = Math.trunc(Scratch.Cast.toNumber(args.LINE));
		if (!Number.isFinite(line) || line < 1 || line > lines.length) return "";
		return lines[line - 1] ?? "";
	}
	linesJson(args) {
		return JSON.stringify(splitLines(Scratch.Cast.toString(args.TEXT)));
	}
	writeLinesToList(args, util) {
		const listIdOrName = Scratch.Cast.toString(args.LIST);
		const stage = Scratch.vm.runtime.getTargetForStage();
		const variable = util.target.lookupVariableById(listIdOrName) ?? stage?.lookupVariableById(listIdOrName) ?? util.target.lookupVariableByNameAndType(listIdOrName, "list") ?? stage?.lookupVariableByNameAndType(listIdOrName, "list");
		if (!variable || variable.type !== "list") throw new Error(`List not found: ${listIdOrName}`);
		variable.value = splitLines(Scratch.Cast.toString(args.TEXT));
		variable._monitorUpToDate = false;
	}
	toScratchBlock(block) {
		return {
			opcode: block.opcode,
			blockType: Scratch.BlockType[block.blockType],
			text: Scratch.translate(block.text),
			arguments: Object.fromEntries(Object.entries(block.arguments).map(([name, argument]) => [name, Object.fromEntries(Object.entries({
				type: Scratch.ArgumentType[argument.type],
				defaultValue: argument.defaultValue,
				menu: argument.menu
			}).filter(([, value]) => value !== void 0))]))
		};
	}
};
function splitLines(text) {
	return text.split(/\r\n|\n|\r/);
}
//#endregion
//#region src/index.ts
if (extensionConfig.unsandboxed && !Scratch.extensions.unsandboxed) throw new Error(`${extensionConfig.name} must run unsandboxed to write to Scratch lists.`);
Scratch.extensions.register(new TextLinesExtension());
//#endregion

})(Scratch);
