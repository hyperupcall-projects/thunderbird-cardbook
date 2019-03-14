if ("undefined" == typeof(cardbookAutocomplete)) {
	try {
		ChromeUtils.import("resource://gre/modules/Services.jsm");
		ChromeUtils.import("chrome://cardbook/content/cardbookRepository.js");
	}
	catch(e) {
		Components.utils.import("resource://gre/modules/Services.jsm");
		Components.utils.import("chrome://cardbook/content/cardbookRepository.js");
	}

	var cardbookAutocomplete = {
		
		iconRuleStrings: {},
		celltextRuleStrings: {},
		textRuleStrings: {},
		
		createCssMsgIconsRules: function (aStyleSheet, aOSName) {
			var ruleIndex1 = aStyleSheet.insertRule(cardbookAutocomplete.iconRuleStrings["local"][aOSName], aStyleSheet.cssRules.length);
			var ruleIndex2 = aStyleSheet.insertRule(cardbookAutocomplete.iconRuleStrings["remote"][aOSName], aStyleSheet.cssRules.length);
			var ruleIndex3 = aStyleSheet.insertRule(cardbookAutocomplete.iconRuleStrings["standard-abook"][aOSName], aStyleSheet.cssRules.length);
		},

		createCssMsgBaseRules: function (aStyleSheet, aStyle, aOSName) {
			cardbookAutocomplete.celltextRuleStrings["LINUX"] = "treechildren::-moz-tree-cell-text(" + aStyle + ") {\
				}";
			cardbookAutocomplete.celltextRuleStrings["WIN"] = "treechildren::-moz-tree-cell-text(" + aStyle + ") {\
				}";
			cardbookAutocomplete.celltextRuleStrings["OSX"] = "treechildren::-moz-tree-cell-text(" + aStyle + ") {\
				margin-top: 2px;\
				margin-bottom: 2px;\
				margin-inline-start: 15px;\
				margin-inline-end: -3px;\
				border: none;\
				}";
			var ruleIndex = aStyleSheet.insertRule(cardbookAutocomplete.celltextRuleStrings[aOSName], aStyleSheet.cssRules.length);
		},

		createCssMsgAccountRules: function (aStyleSheet, aStyle, aColor, aOSName, aTreeCellProperty, aColorProperty) {
			cardbookAutocomplete.textRuleStrings["LINUX"] = "treechildren::" + aTreeCellProperty + "(" + aStyle + ") {\
				" + aColorProperty + ": " + aColor + ";\
				}";
			cardbookAutocomplete.textRuleStrings["WIN"] = "treechildren::" + aTreeCellProperty + "(" + aStyle + ") {\
				" + aColorProperty + ": " + aColor + ";\
				}";
			cardbookAutocomplete.textRuleStrings["OSX"] = "treechildren::" + aTreeCellProperty + "(" + aStyle + ") {\
				" + aColorProperty + ": " + aColor + ";\
				}";
			var ruleIndex = aStyleSheet.insertRule(cardbookAutocomplete.textRuleStrings[aOSName], aStyleSheet.cssRules.length);
		},

		createCssMsgAccountRules60: function (aStyleSheet, aStyle, aColor, aOSName, aColorProperty) {
			cardbookAutocomplete.textRuleStrings["LINUX"] = ".autocomplete-richlistitem[type=\"" + aStyle + "\"]{\
				" + aColorProperty + ": " + aColor + ";\
				}";
			cardbookAutocomplete.textRuleStrings["WIN"] = ".autocomplete-richlistitem[type=\"" + aStyle + "\"]{\
				" + aColorProperty + ": " + aColor + ";\
				}";
			cardbookAutocomplete.textRuleStrings["OSX"] = ".autocomplete-richlistitem[type=\"" + aStyle + "\"]{\
				" + aColorProperty + ": " + aColor + ";\
				}";
			var ruleIndex = aStyleSheet.insertRule(cardbookAutocomplete.textRuleStrings[aOSName], aStyleSheet.cssRules.length);
		},

		createCssMsgAccountSelectedRules60: function (aStyleSheet, aStyle, aColor, aOSName, aColorProperty) {
			cardbookAutocomplete.textRuleStrings["LINUX"] = ".autocomplete-richlistitem[type=\"" + aStyle + "\"][selected=\"true\"]{\
				" + aColorProperty + ": " + aColor + ";\
				}";
			cardbookAutocomplete.textRuleStrings["WIN"] = ".autocomplete-richlistitem[type=\"" + aStyle + "\"][selected=\"true\"]{\
				" + aColorProperty + ": " + aColor + ";\
				}";
			cardbookAutocomplete.textRuleStrings["OSX"] = ".autocomplete-richlistitem[type=\"" + aStyle + "\"][selected=\"true\"]{\
				" + aColorProperty + ": " + aColor + ";\
				}";
			var ruleIndex = aStyleSheet.insertRule(cardbookAutocomplete.textRuleStrings[aOSName], aStyleSheet.cssRules.length);
		},

		loadCssRules: function () {
			try {
				if (navigator.appVersion.includes("Win")) {
					var OSName="WIN";
				} else if (navigator.appVersion.includes("Mac")) {
					var OSName="OSX";
				} else {
					var OSName="LINUX";
				}
				var autocompleteWithColor = cardbookPreferences.getBoolPref("extensions.cardbook.autocompleteWithColor");
				var useColor = cardbookPreferences.getStringPref("extensions.cardbook.useColor");
				for (var prop in document.styleSheets) {
					var styleSheet = document.styleSheets[prop];
					if (styleSheet.href == "chrome://cardbook/skin/cardbookAutocomplete.css") {
						cardbookRepository.deleteCssAllRules(styleSheet);
						for (var i = 0; i < cardbookRepository.cardbookAccounts.length; i++) {
							if (cardbookRepository.cardbookAccounts[i][1] && cardbookRepository.cardbookAccounts[i][5] && cardbookRepository.cardbookAccounts[i][6] != "SEARCH") {
								var dirPrefId = cardbookRepository.cardbookAccounts[i][4];
								var myColor = cardbookPreferences.getColor(dirPrefId)
								var oppositeColor = cardbookRepository.getTextColorFromBackgroundColor(myColor);
								var myStyle = cardbookRepository.getABIconType(cardbookRepository.cardbookAccounts[i][6]) + "_color_" + dirPrefId;
								if (Services.vc.compare(Services.appinfo.version, "60") >= 0) {
									if (useColor == "text" && autocompleteWithColor) {
										cardbookAutocomplete.createCssMsgAccountRules60(styleSheet, myStyle, myColor, OSName, "color");
										cardbookAutocomplete.createCssMsgAccountRules60(styleSheet, myStyle, oppositeColor, OSName, "background-color");
										cardbookAutocomplete.createCssMsgAccountSelectedRules60(styleSheet, myStyle, "HighlightText", OSName, "color");
										cardbookAutocomplete.createCssMsgAccountSelectedRules60(styleSheet, myStyle, "Highlight", OSName, "background-color");
									} else if (useColor == "background" && autocompleteWithColor) {
										cardbookAutocomplete.createCssMsgAccountRules60(styleSheet, myStyle, myColor, OSName, "background-color");
										cardbookAutocomplete.createCssMsgAccountRules60(styleSheet, myStyle, oppositeColor, OSName, "color");
										cardbookAutocomplete.createCssMsgAccountSelectedRules60(styleSheet, myStyle, "Highlight", OSName, "background-color");
										cardbookAutocomplete.createCssMsgAccountSelectedRules60(styleSheet, myStyle, "HighlightText", OSName, "color");
									}
								} else {
									var myFocusedStyle = cardbookRepository.getABIconType(cardbookRepository.cardbookAccounts[i][6]) + "_color_" + dirPrefId + ", selected";
									cardbookAutocomplete.createCssMsgBaseRules(styleSheet, myStyle, OSName);
									if (useColor == "text" && autocompleteWithColor) {
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myStyle, myColor, OSName, "-moz-tree-cell-text", "color");
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myStyle, oppositeColor, OSName, "-moz-tree-cell", "background-color");
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myFocusedStyle, "HighlightText", OSName, "-moz-tree-cell-text", "color");
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myFocusedStyle, "Highlight", OSName, "-moz-tree-cell", "background-color");
									} else if (useColor == "background" && autocompleteWithColor) {
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myStyle, myColor, OSName, "-moz-tree-cell", "background-color");
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myStyle, oppositeColor, OSName, "-moz-tree-cell-text", "color");
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myFocusedStyle, "Highlight", OSName, "-moz-tree-cell", "background-color");
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myFocusedStyle, "HighlightText", OSName, "-moz-tree-cell-text", "color");
									}
								}
							}
						}
						for (var category in cardbookRepository.cardbookCategoryColors) {
							var color = cardbookRepository.cardbookCategoryColors[category];
							var oppositeColor = cardbookRepository.getTextColorFromBackgroundColor(color);
							for (type of cardbookRepository.getABIconType("ALL")) {
								var myStyle =  type + "_color_category_" + cardbookUtils.formatCategoryForCss(category);
								if (Services.vc.compare(Services.appinfo.version, "60") >= 0) {
									if (useColor == "text" && autocompleteWithColor) {
										cardbookAutocomplete.createCssMsgAccountRules60(styleSheet, myStyle, color, OSName, "color");
										cardbookAutocomplete.createCssMsgAccountRules60(styleSheet, myStyle, oppositeColor, OSName, "background-color");
										cardbookAutocomplete.createCssMsgAccountSelectedRules60(styleSheet, myStyle, "HighlightText", OSName, "color");
										cardbookAutocomplete.createCssMsgAccountSelectedRules60(styleSheet, myStyle, "Highlight", OSName, "background-color");
									} else if (useColor == "background" && autocompleteWithColor) {
										cardbookAutocomplete.createCssMsgAccountRules60(styleSheet, myStyle, color, OSName, "background-color");
										cardbookAutocomplete.createCssMsgAccountRules60(styleSheet, myStyle, oppositeColor, OSName, "color");
										cardbookAutocomplete.createCssMsgAccountSelectedRules60(styleSheet, myStyle, "Highlight", OSName, "background-color");
										cardbookAutocomplete.createCssMsgAccountSelectedRules60(styleSheet, myStyle, "HighlightText", OSName, "color");
									}
								} else {
									var myFocusedStyle = type + "_color_category_" + cardbookUtils.formatCategoryForCss(category) + ", selected";
									if (useColor == "text" && autocompleteWithColor) {
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myStyle, color, OSName, "-moz-tree-cell-text", "color");
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myStyle, oppositeColor, OSName, "-moz-tree-cell", "background-color");
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myFocusedStyle, "HighlightText", OSName, "-moz-tree-cell-text", "color");
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myFocusedStyle, "Highlight", OSName, "-moz-tree-cell", "background-color");
									} else if (useColor == "background" && autocompleteWithColor) {
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myStyle, color, OSName, "-moz-tree-cell", "background-color");
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myStyle, oppositeColor, OSName, "-moz-tree-cell-text", "color");
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myFocusedStyle, "Highlight", OSName, "-moz-tree-cell", "background-color");
										cardbookAutocomplete.createCssMsgAccountRules(styleSheet, myFocusedStyle, "HighlightText", OSName, "-moz-tree-cell-text", "color");
									}
								}
							}
						}
						cardbookAutocomplete.createCssMsgIconsRules(styleSheet, OSName);
						cardbookRepository.reloadCss(styleSheet.href);
					}
				}
			}
			catch (e) {}
		},

		setCompletion: function(aTextBox) {
			try {
				let attrArray = aTextBox.getAttribute('autocompletesearch').split(" ");
				if (cardbookPreferences.getBoolPref("extensions.cardbook.autocompletion")) {
					let index1 = attrArray.indexOf('addrbook');
					if (index1 > -1) {
						attrArray.splice(index1, 1);
					}
					let index2 = attrArray.indexOf('ldap');
					if (index2 > -1) {
						attrArray.splice(index2, 1);
					}
					if (attrArray.indexOf('addrbook-cardbook') == -1) {
						attrArray.push('addrbook-cardbook');
					}
					let resultArray = cardbookUtils.cleanArray(attrArray);
					aTextBox.setAttribute('autocompletesearch', resultArray.join(' '));
				} else {
					let index1 = attrArray.indexOf('addrbook-cardbook');
					if (index1 > -1) {
						attrArray.splice(index1, 1);
					}
					if (attrArray.indexOf('addrbook') == -1) {
						attrArray.push('addrbook');
					}
					if (attrArray.indexOf('ldap') == -1) {
						attrArray.push('ldap');
					}
					let resultArray = cardbookUtils.cleanArray(attrArray);
					aTextBox.setAttribute('autocompletesearch', resultArray.join(' '));
				}
				if (cardbookPreferences.getBoolPref("extensions.cardbook.debugMode") || cardbookPreferences.getBoolPref("extensions.cardbook.autocompleteShowAddressbook")) {
					aTextBox.showCommentColumn = true;
				} else {
					aTextBox.showCommentColumn = false;
				}
			} catch(e) {
				wdw_cardbooklog.updateStatusProgressInformation("cardbookAutocomplete.setCompletion error : " + e, "Error");
			};
		},

		setLightningCompletion: function() {
			cardbookAutocomplete.setCompletion(document.getElementById("attendeeCol3#1"));
		},

		setMsgCompletion: function() {
			cardbookAutocomplete.setCompletion(document.getElementById("addressCol2#1"));
		}

	};
};
