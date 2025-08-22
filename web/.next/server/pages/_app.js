/*
 * ATTENTION: An "eval-source-map" devtool has been used.
 * This devtool is neither made for production nor for readable output files.
 * It uses "eval()" calls to create a separate source file with attached SourceMaps in the browser devtools.
 * If you are trying to read the output file, select a different devtool (https://webpack.js.org/configuration/devtool/)
 * or disable the default devtool with "devtool: false".
 * If you are looking for production-ready output files, see mode: "production" (https://webpack.js.org/configuration/mode/).
 */
(() => {
var exports = {};
exports.id = "pages/_app";
exports.ids = ["pages/_app"];
exports.modules = {

/***/ "./src/pages/_app.tsx":
/*!****************************!*\
  !*** ./src/pages/_app.tsx ***!
  \****************************/
/***/ ((__unused_webpack_module, __webpack_exports__, __webpack_require__) => {

"use strict";
eval("__webpack_require__.r(__webpack_exports__);\n/* harmony export */ __webpack_require__.d(__webpack_exports__, {\n/* harmony export */   \"default\": () => (/* binding */ App)\n/* harmony export */ });\n/* harmony import */ var react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__ = __webpack_require__(/*! react/jsx-dev-runtime */ \"react/jsx-dev-runtime\");\n/* harmony import */ var react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0___default = /*#__PURE__*/__webpack_require__.n(react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__);\n/* harmony import */ var react__WEBPACK_IMPORTED_MODULE_1__ = __webpack_require__(/*! react */ \"react\");\n/* harmony import */ var react__WEBPACK_IMPORTED_MODULE_1___default = /*#__PURE__*/__webpack_require__.n(react__WEBPACK_IMPORTED_MODULE_1__);\n/* harmony import */ var _styles_css__WEBPACK_IMPORTED_MODULE_2__ = __webpack_require__(/*! ../styles.css */ \"./src/styles.css\");\n/* harmony import */ var _styles_css__WEBPACK_IMPORTED_MODULE_2___default = /*#__PURE__*/__webpack_require__.n(_styles_css__WEBPACK_IMPORTED_MODULE_2__);\n/* harmony import */ var next_link__WEBPACK_IMPORTED_MODULE_3__ = __webpack_require__(/*! next/link */ \"./node_modules/next/link.js\");\n/* harmony import */ var next_link__WEBPACK_IMPORTED_MODULE_3___default = /*#__PURE__*/__webpack_require__.n(next_link__WEBPACK_IMPORTED_MODULE_3__);\n\n\n\n\nfunction App({ Component, pageProps }) {\n    return /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)(react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.Fragment, {\n        children: [\n            /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)(\"header\", {\n                className: \"header\",\n                children: [\n                    /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)(\"div\", {\n                        className: \"brand\",\n                        children: \"AI Family Doctor\"\n                    }, void 0, false, {\n                        fileName: \"C:\\\\Users\\\\tintinapol\\\\ai-family-doctor\\\\web\\\\src\\\\pages\\\\_app.tsx\",\n                        lineNumber: 10,\n                        columnNumber: 9\n                    }, this),\n                    /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)(\"nav\", {\n                        className: \"nav\",\n                        children: [\n                            /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)((next_link__WEBPACK_IMPORTED_MODULE_3___default()), {\n                                href: \"/\",\n                                children: \"Login\"\n                            }, void 0, false, {\n                                fileName: \"C:\\\\Users\\\\tintinapol\\\\ai-family-doctor\\\\web\\\\src\\\\pages\\\\_app.tsx\",\n                                lineNumber: 12,\n                                columnNumber: 11\n                            }, this),\n                            /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)((next_link__WEBPACK_IMPORTED_MODULE_3___default()), {\n                                href: \"/household\",\n                                children: \"Household\"\n                            }, void 0, false, {\n                                fileName: \"C:\\\\Users\\\\tintinapol\\\\ai-family-doctor\\\\web\\\\src\\\\pages\\\\_app.tsx\",\n                                lineNumber: 13,\n                                columnNumber: 11\n                            }, this),\n                            /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)((next_link__WEBPACK_IMPORTED_MODULE_3___default()), {\n                                href: \"/consults\",\n                                children: \"Consults\"\n                            }, void 0, false, {\n                                fileName: \"C:\\\\Users\\\\tintinapol\\\\ai-family-doctor\\\\web\\\\src\\\\pages\\\\_app.tsx\",\n                                lineNumber: 14,\n                                columnNumber: 11\n                            }, this),\n                            /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)((next_link__WEBPACK_IMPORTED_MODULE_3___default()), {\n                                href: \"/ai-consult\",\n                                children: \"AI Consult\"\n                            }, void 0, false, {\n                                fileName: \"C:\\\\Users\\\\tintinapol\\\\ai-family-doctor\\\\web\\\\src\\\\pages\\\\_app.tsx\",\n                                lineNumber: 15,\n                                columnNumber: 11\n                            }, this),\n                            /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)((next_link__WEBPACK_IMPORTED_MODULE_3___default()), {\n                                href: \"/pricing\",\n                                children: \"Pricing\"\n                            }, void 0, false, {\n                                fileName: \"C:\\\\Users\\\\tintinapol\\\\ai-family-doctor\\\\web\\\\src\\\\pages\\\\_app.tsx\",\n                                lineNumber: 16,\n                                columnNumber: 11\n                            }, this),\n                            /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)(\"button\", {\n                                className: \"btn secondary\",\n                                onClick: ()=>{\n                                    const root = document.documentElement;\n                                    const dark = root.classList.toggle(\"theme-dark\");\n                                    try {\n                                        localStorage.setItem(\"theme\", dark ? \"dark\" : \"light\");\n                                    } catch  {}\n                                },\n                                style: {\n                                    marginLeft: 12\n                                },\n                                children: \"Toggle theme\"\n                            }, void 0, false, {\n                                fileName: \"C:\\\\Users\\\\tintinapol\\\\ai-family-doctor\\\\web\\\\src\\\\pages\\\\_app.tsx\",\n                                lineNumber: 17,\n                                columnNumber: 11\n                            }, this)\n                        ]\n                    }, void 0, true, {\n                        fileName: \"C:\\\\Users\\\\tintinapol\\\\ai-family-doctor\\\\web\\\\src\\\\pages\\\\_app.tsx\",\n                        lineNumber: 11,\n                        columnNumber: 9\n                    }, this)\n                ]\n            }, void 0, true, {\n                fileName: \"C:\\\\Users\\\\tintinapol\\\\ai-family-doctor\\\\web\\\\src\\\\pages\\\\_app.tsx\",\n                lineNumber: 9,\n                columnNumber: 7\n            }, this),\n            /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)(\"main\", {\n                className: \"container\",\n                children: /*#__PURE__*/ (0,react_jsx_dev_runtime__WEBPACK_IMPORTED_MODULE_0__.jsxDEV)(Component, {\n                    ...pageProps\n                }, void 0, false, {\n                    fileName: \"C:\\\\Users\\\\tintinapol\\\\ai-family-doctor\\\\web\\\\src\\\\pages\\\\_app.tsx\",\n                    lineNumber: 29,\n                    columnNumber: 9\n                }, this)\n            }, void 0, false, {\n                fileName: \"C:\\\\Users\\\\tintinapol\\\\ai-family-doctor\\\\web\\\\src\\\\pages\\\\_app.tsx\",\n                lineNumber: 28,\n                columnNumber: 7\n            }, this)\n        ]\n    }, void 0, true);\n}\n//# sourceURL=[module]\n//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiLi9zcmMvcGFnZXMvX2FwcC50c3giLCJtYXBwaW5ncyI6Ijs7Ozs7Ozs7Ozs7OztBQUMwQjtBQUNIO0FBQ007QUFFZCxTQUFTRSxJQUFJLEVBQUVDLFNBQVMsRUFBRUMsU0FBUyxFQUFZO0lBQzVELHFCQUNFOzswQkFDRSw4REFBQ0M7Z0JBQU9DLFdBQVU7O2tDQUNoQiw4REFBQ0M7d0JBQUlELFdBQVU7a0NBQVE7Ozs7OztrQ0FDdkIsOERBQUNFO3dCQUFJRixXQUFVOzswQ0FDYiw4REFBQ0wsa0RBQUlBO2dDQUFDUSxNQUFLOzBDQUFJOzs7Ozs7MENBQ2YsOERBQUNSLGtEQUFJQTtnQ0FBQ1EsTUFBSzswQ0FBYTs7Ozs7OzBDQUN4Qiw4REFBQ1Isa0RBQUlBO2dDQUFDUSxNQUFLOzBDQUFZOzs7Ozs7MENBQ3ZCLDhEQUFDUixrREFBSUE7Z0NBQUNRLE1BQUs7MENBQWM7Ozs7OzswQ0FDekIsOERBQUNSLGtEQUFJQTtnQ0FBQ1EsTUFBSzswQ0FBVzs7Ozs7OzBDQUN0Qiw4REFBQ0M7Z0NBQ0NKLFdBQVU7Z0NBQ1ZLLFNBQVM7b0NBQ1AsTUFBTUMsT0FBT0MsU0FBU0MsZUFBZTtvQ0FDckMsTUFBTUMsT0FBT0gsS0FBS0ksU0FBUyxDQUFDQyxNQUFNLENBQUM7b0NBQ25DLElBQUk7d0NBQUVDLGFBQWFDLE9BQU8sQ0FBQyxTQUFTSixPQUFPLFNBQVM7b0NBQVUsRUFBRSxPQUFNLENBQUM7Z0NBQ3pFO2dDQUNBSyxPQUFPO29DQUFFQyxZQUFZO2dDQUFHOzBDQUN6Qjs7Ozs7Ozs7Ozs7Ozs7Ozs7OzBCQUdMLDhEQUFDQztnQkFBS2hCLFdBQVU7MEJBQ2QsNEVBQUNIO29CQUFXLEdBQUdDLFNBQVM7Ozs7Ozs7Ozs7Ozs7QUFJaEMiLCJzb3VyY2VzIjpbIndlYnBhY2s6Ly9haS1mYW1pbHktZG9jdG9yLXdlYi8uL3NyYy9wYWdlcy9fYXBwLnRzeD9mOWQ2Il0sInNvdXJjZXNDb250ZW50IjpbImltcG9ydCB0eXBlIHsgQXBwUHJvcHMgfSBmcm9tICduZXh0L2FwcCc7XG5pbXBvcnQgUmVhY3QgZnJvbSAncmVhY3QnO1xuaW1wb3J0ICcuLi9zdHlsZXMuY3NzJztcbmltcG9ydCBMaW5rIGZyb20gJ25leHQvbGluayc7XG5cbmV4cG9ydCBkZWZhdWx0IGZ1bmN0aW9uIEFwcCh7IENvbXBvbmVudCwgcGFnZVByb3BzIH06IEFwcFByb3BzKSB7XG4gIHJldHVybiAoXG4gICAgPD5cbiAgICAgIDxoZWFkZXIgY2xhc3NOYW1lPVwiaGVhZGVyXCI+XG4gICAgICAgIDxkaXYgY2xhc3NOYW1lPVwiYnJhbmRcIj5BSSBGYW1pbHkgRG9jdG9yPC9kaXY+XG4gICAgICAgIDxuYXYgY2xhc3NOYW1lPVwibmF2XCI+XG4gICAgICAgICAgPExpbmsgaHJlZj1cIi9cIj5Mb2dpbjwvTGluaz5cbiAgICAgICAgICA8TGluayBocmVmPVwiL2hvdXNlaG9sZFwiPkhvdXNlaG9sZDwvTGluaz5cbiAgICAgICAgICA8TGluayBocmVmPVwiL2NvbnN1bHRzXCI+Q29uc3VsdHM8L0xpbms+XG4gICAgICAgICAgPExpbmsgaHJlZj1cIi9haS1jb25zdWx0XCI+QUkgQ29uc3VsdDwvTGluaz5cbiAgICAgICAgICA8TGluayBocmVmPVwiL3ByaWNpbmdcIj5QcmljaW5nPC9MaW5rPlxuICAgICAgICAgIDxidXR0b25cbiAgICAgICAgICAgIGNsYXNzTmFtZT1cImJ0biBzZWNvbmRhcnlcIlxuICAgICAgICAgICAgb25DbGljaz17KCkgPT4ge1xuICAgICAgICAgICAgICBjb25zdCByb290ID0gZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50O1xuICAgICAgICAgICAgICBjb25zdCBkYXJrID0gcm9vdC5jbGFzc0xpc3QudG9nZ2xlKCd0aGVtZS1kYXJrJyk7XG4gICAgICAgICAgICAgIHRyeSB7IGxvY2FsU3RvcmFnZS5zZXRJdGVtKCd0aGVtZScsIGRhcmsgPyAnZGFyaycgOiAnbGlnaHQnKTsgfSBjYXRjaCB7fVxuICAgICAgICAgICAgfX1cbiAgICAgICAgICAgIHN0eWxlPXt7IG1hcmdpbkxlZnQ6IDEyIH19XG4gICAgICAgICAgPlRvZ2dsZSB0aGVtZTwvYnV0dG9uPlxuICAgICAgICA8L25hdj5cbiAgICAgIDwvaGVhZGVyPlxuICAgICAgPG1haW4gY2xhc3NOYW1lPVwiY29udGFpbmVyXCI+XG4gICAgICAgIDxDb21wb25lbnQgey4uLnBhZ2VQcm9wc30gLz5cbiAgICAgIDwvbWFpbj5cbiAgICA8Lz5cbiAgKTtcbn1cbiJdLCJuYW1lcyI6WyJSZWFjdCIsIkxpbmsiLCJBcHAiLCJDb21wb25lbnQiLCJwYWdlUHJvcHMiLCJoZWFkZXIiLCJjbGFzc05hbWUiLCJkaXYiLCJuYXYiLCJocmVmIiwiYnV0dG9uIiwib25DbGljayIsInJvb3QiLCJkb2N1bWVudCIsImRvY3VtZW50RWxlbWVudCIsImRhcmsiLCJjbGFzc0xpc3QiLCJ0b2dnbGUiLCJsb2NhbFN0b3JhZ2UiLCJzZXRJdGVtIiwic3R5bGUiLCJtYXJnaW5MZWZ0IiwibWFpbiJdLCJzb3VyY2VSb290IjoiIn0=\n//# sourceURL=webpack-internal:///./src/pages/_app.tsx\n");

/***/ }),

/***/ "./src/styles.css":
/*!************************!*\
  !*** ./src/styles.css ***!
  \************************/
/***/ (() => {



/***/ }),

/***/ "next/dist/compiled/next-server/pages.runtime.dev.js":
/*!**********************************************************************!*\
  !*** external "next/dist/compiled/next-server/pages.runtime.dev.js" ***!
  \**********************************************************************/
/***/ ((module) => {

"use strict";
module.exports = require("next/dist/compiled/next-server/pages.runtime.dev.js");

/***/ }),

/***/ "react":
/*!************************!*\
  !*** external "react" ***!
  \************************/
/***/ ((module) => {

"use strict";
module.exports = require("react");

/***/ }),

/***/ "react/jsx-dev-runtime":
/*!****************************************!*\
  !*** external "react/jsx-dev-runtime" ***!
  \****************************************/
/***/ ((module) => {

"use strict";
module.exports = require("react/jsx-dev-runtime");

/***/ }),

/***/ "react/jsx-runtime":
/*!************************************!*\
  !*** external "react/jsx-runtime" ***!
  \************************************/
/***/ ((module) => {

"use strict";
module.exports = require("react/jsx-runtime");

/***/ })

};
;

// load runtime
var __webpack_require__ = require("../webpack-runtime.js");
__webpack_require__.C(exports);
var __webpack_exec__ = (moduleId) => (__webpack_require__(__webpack_require__.s = moduleId))
var __webpack_exports__ = __webpack_require__.X(0, ["vendor-chunks/next","vendor-chunks/@swc"], () => (__webpack_exec__("./src/pages/_app.tsx")));
module.exports = __webpack_exports__;

})();