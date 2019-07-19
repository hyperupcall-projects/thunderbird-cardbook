if ("undefined" == typeof(cardbookUtils)) {
	try {
		ChromeUtils.import("resource:///modules/mailServices.js");
		ChromeUtils.import("resource://gre/modules/Services.jsm");
		ChromeUtils.import("chrome://cardbook/content/cardbookRepository.js");
	}
	catch(e) {
		Components.utils.import("resource:///modules/mailServices.js");
		Components.utils.import("resource://gre/modules/Services.jsm");
		Components.utils.import("chrome://cardbook/content/cardbookRepository.js");
	}

	var cardbookUtils = {
		
		formatTelForSearching: function (aString) {
			// +33 6 45 44 42 25 should be equal to 06 45 44 42 25 should be equal to 00 33 6 45 44 42 25 should be equal to 0645444225
			return aString.replace(/^\+\d+\s+/g, "").replace(/^00\s+\d+\s+/g, "").replace(/\D/g, "").replace(/^0/g, "");
		},

		formatTelForOpenning: function (aString) {
			return aString.replace(/\s*/g, "").replace(/-*/g, "").replace(/\.*/g, "");
		},

		formatIMPPForOpenning: function (aString) {
			return aString.replace(/\s*/g, "");
		},

		formatExtension: function (aExtension, aVersion) {
			switch (aExtension) {
				case "JPG":
				case "jpg":
					aExtension = "jpeg";
					break;
				case "TIF":
				case "tif":
					aExtension = "tiff";
					break;
				case "":
					aExtension = "jpeg";
			}
			if (aVersion == "4.0") {
				aExtension = aExtension.toLowerCase();
			} else {
				aExtension = aExtension.toUpperCase();
			}
			return aExtension;
		},

		cleanCategories: function (aCategoryList) {
			function filterCategories(element) {
				return (element != cardbookRepository.cardbookUncategorizedCards);
			}
			return cardbookRepository.arrayUnique(aCategoryList.filter(filterCategories));
		},

		formatCategories: function (aCategoryList) {
			return cardbookUtils.sortArrayByString(aCategoryList,1).join("\n");
		},

		formatCategoryForCss: function (aCategory) {
			return aCategory.replace(/[!\"#$%&'\(\)\*\+,\.\/:;<=>\?\@\[\\\]\^`\{\|\}~ ]/g, '_');
		},

		formatTypesForDisplay: function (aTypeList) {
			aTypeList = cardbookUtils.cleanArray(aTypeList);
			return cardbookUtils.sortArrayByString(aTypeList,1).join("    ");
		},

		// aTypesList should be escaped
		// TYPE="WORK,VOICE" would be splitted into TYPE=WORK,TYPE=HOME
		// the duplicate types would also be removed
		formatTypes: function (aTypesList) {
			var result = [];
			for (var i = 0; i < aTypesList.length; i++) {
				var myTempString = aTypesList[i].replace(/\"/g,"");
				if ((myTempString.indexOf(",") != -1) && (myTempString.indexOf("TYPE=",0) == 0)) {
					var myTempArray = myTempString.replace(/^TYPE=/, "").split(",");
					for (var j = 0; j < myTempArray.length; j++) {
						result.push("TYPE=" + myTempArray[j]);
					}
				} else if (myTempString && myTempString != "") {
					result.push(myTempString);
				}
			}
			return cardbookRepository.arrayUnique(result);
		},

		formatAddress: function(aAddress) {
			var result =  "";
			var resultArray =  [];
			var myAdrFormula = cardbookPreferences.getStringPref("extensions.cardbook.adrFormula");
			if (myAdrFormula == "") {
				myAdrFormula = cardbookRepository.defaultAdrFormula;
			}
			result = cardbookUtils.getStringFromFormula(myAdrFormula, aAddress);
			var re = /[\n\u0085\u2028\u2029]|\r\n?/;
			var myAdrResultArray = result.split(re);
			return cardbookUtils.cleanArray(myAdrResultArray).join("\n");
		},

		getCardRegion: function (aCard) {
			var i = 0;
			while (true) {
				if (aCard.adr[i] && aCard.adr[i][0]) {
					var country = aCard.adr[i][0][6].toUpperCase();
					if (country != "") {
						var regionBundle = Services.strings.createBundle("chrome://global/locale/regionNames.properties");
						// maybe a country code
						if (country.length == 2) {
							try {
								var regionName = regionBundle.GetStringFromName(country.toLowerCase());
								return country;
							} catch (e) {}
						}
						// let's try to find a known country
						var enumerator = regionBundle.getSimpleEnumeration();
						while (enumerator.hasMoreElements()) {
							var string = enumerator.getNext().QueryInterface(Components.interfaces.nsIPropertyElement);
							if (country == string.value.toUpperCase()) {
								return string.key.toUpperCase();
							}
						}
					}
					i++;
				} else {
					return cardbookPreferences.getStringPref("extensions.cardbook.defaultRegion");
				}
			}
		},

		panelMenupopupHiding: function (aEvent, aType, aMenupopupName) {
			cardbookUtils.updateComplexMenulist(aType, aMenupopupName);
			if (aType === "type") {
				return true;
			} else {
				return aEvent.explicitOriginalTarget.localName != "menuitem";
			}
		},

		panelMenulistKeydown: function (aEvent, aType, aMenupopupName) {
			let myMenupopup = document.getElementById(aMenupopupName);
			let myTextbox = document.getElementById(aMenupopupName.replace("Menupopup", "Textbox"));
			switch (aEvent.key) {
				case "ArrowDown":
				case "ArrowUp":
					myMenupopup.openPopup(myMenupopup, "after_start", 0, 0, false, false);
					setTimeout(function() {
							myTextbox.focus();
						}, 0);
					aEvent.preventDefault();
					return;
				default:
					return;
			}
		},

		panelMenulistKeyup: function (aEvent, aType, aMenupopupName) {
			let myMenupopup = document.getElementById(aMenupopupName);
			let myMenulist = document.getElementById(aMenupopupName.replace("Menupopup", "Menulist"));
			var myLabel = myMenulist.getAttribute('label');
			if (aType == "category") {
				if (myLabel == cardbookRepository.strBundle.GetStringFromName("multipleCategories")) {
					return;
				}
			} else if (aType == "type") {
				if (myLabel == cardbookRepository.strBundle.GetStringFromName("multipleTypes")) {
					return;
				}
			}
			for (var i = 0; i < myMenupopup.childNodes.length; i++) {
				var child = myMenupopup.childNodes[i];
				if (child.getAttribute('label') == myLabel) {
					child.setAttribute("checked", "true");
				} else {
					child.removeAttribute("checked");
				}
			}
		},

		panelTextboxKeydown: function (aEvent, aType, aMenupopupName) {
			let itemValue = aEvent.target.value;
			let myMenupopup = document.getElementById(aMenupopupName);
			let myMenulist = document.getElementById(aMenupopupName.replace("Menupopup", "Menulist"));
			switch (aEvent.key) {
				case "Escape":
					if (itemValue) {
						aEvent.target.value = "";
					} else {
						myMenupopup.hidePopup();
					}
					setTimeout(function() {
							myMenulist.focus();
						}, 0);
					aEvent.preventDefault();
					return;
				case "Enter":
					itemValue = itemValue.trim();
					if (itemValue != "") {
						break;
					}
					return;
				default:
					return;
			}
			aEvent.preventDefault();

			let itemList = myMenupopup.querySelectorAll("menuitem.cardbook-item");
			let items = Array.from(itemList, item => item.getAttribute("label"));
			
			let newIndex = items.indexOf(itemValue);
			if (newIndex > -1) {
				itemList[newIndex].setAttribute("checked", true);
			} else {
				items.push(itemValue);
				items = cardbookUtils.sortArrayByString(items,1);
				newIndex = items.indexOf(itemValue);
				
				let item = document.createElement("menuitem");
				item.setAttribute("class", "menuitem-iconic cardbook-item");
				item.setAttribute("label", itemValue);
				item.setAttribute("value", itemValue);
				if (aType == "type") {
					item.setAttribute("type", "radio");
				} else {
					item.setAttribute("type", "checkbox");
				}
				item.setAttribute("checked", true);
				myMenupopup.insertBefore(item, itemList[newIndex]);
			}
			
			aEvent.target.value = "";
			// By pushing this to the end of the event loop, the other checked items in the list
			// are cleared, where only one category is allowed.
			setTimeout(function() {
					cardbookUtils.updateComplexMenulist(aType, aMenupopupName);
				}, 0);
		},

		updateComplexMenulist: function (aType, aMenupopupName) {
			let myMenupopup = document.getElementById(aMenupopupName);
			let myMenulist = document.getElementById(aMenupopupName.replace("Menupopup", "Menulist"));

			let label = "";
			let itemsList = myMenupopup.querySelectorAll("menuitem.cardbook-item[checked]");
			if (itemsList.length > 1) {
				if (aType == "category") {
					label = cardbookRepository.strBundle.GetStringFromName("multipleCategories");
				} else if (aType == "type") {
					label = cardbookRepository.strBundle.GetStringFromName("multipleTypes");
				}
			} else if (itemsList.length == 1) {
				label = itemsList[0].getAttribute("label");
			} else {
				if (aType == "category") {
					label = cardbookRepository.strBundle.GetStringFromName("none");
				} else if (aType == "type") {
					// label = cardbookRepository.strBundle.GetStringFromName("noType");
					// better empty
					label = "";
				}
			}
			myMenulist.setAttribute("label", label);
		},

		sumElements: function (aObject) {
			var sum = 0;
			for (var i in aObject) {
				sum = sum + aObject[i];
			}
			return sum;
		},
		
		getName: function (aCard) {
			if (aCard.isAList || cardbookRepository.showNameAs == "DSP") {
				return aCard.fn;
			}
			if (aCard.lastname != "" && aCard.firstname != "") {
				let result = "";
				if (cardbookRepository.showNameAs == "LF") {
					result = aCard.lastname + " " + aCard.firstname;
				} else if (cardbookRepository.showNameAs == "FL") {
					result = aCard.firstname + " " + aCard.lastname;
				} else if (cardbookRepository.showNameAs == "LFCOMMA") {
					result = aCard.lastname + ", " + aCard.firstname;
				}
				return result.trim();
			} else {
				return aCard.fn;
			}
		},

		getCardFromEmail: function(aEmail) {
			var myTestString = aEmail.toLowerCase();
			for (var i = 0; i < cardbookRepository.cardbookAccounts.length; i++) {
				if (cardbookRepository.cardbookAccounts[i][1] && cardbookRepository.cardbookAccounts[i][5] && (cardbookRepository.cardbookAccounts[i][6] != "SEARCH")) {
					var myDirPrefId = cardbookRepository.cardbookAccounts[i][4];
					if (cardbookRepository.cardbookCardEmails[myDirPrefId]) {
						if (cardbookRepository.cardbookCardEmails[myDirPrefId][myTestString]) {
							return cardbookRepository.cardbookCardEmails[myDirPrefId][myTestString][0];
						}
					}
				}
			}
		},

		sortCardsTreeArrayByString: function (aArray, aIndex, aInvert) {
			if (Services.locale.getApplicationLocale) {
				var collator = Components.classes["@mozilla.org/intl/collation-factory;1"].getService(Components.interfaces.nsICollationFactory).CreateCollation(Services.locale.getApplicationLocale());
			} else {
				var collator = Components.classes["@mozilla.org/intl/collation-factory;1"].getService(Components.interfaces.nsICollationFactory).CreateCollation();
			}
			function compare1(a, b) { return collator.compareString(0, a[aIndex], b[aIndex])*aInvert; };
			function compare2(a, b) { return collator.compareString(0, a, b)*aInvert; };
			function compare3(a, b) { return collator.compareString(0, cardbookUtils.getName(a), cardbookUtils.getName(b))*aInvert; };
			function compare4(a, b) { return ((a.isAList === b.isAList)? 0 : a.isAList? -1 : 1)*aInvert; };
			function compare5(a, b) { return collator.compareString(0, cardbookUtils.getCardValueByField(a, aIndex, false), cardbookUtils.getCardValueByField(b, aIndex, false))*aInvert; };
			function compare6(a, b) { return collator.compareString(0, cardbookRepository.cardbookGenderLookup[a.gender], cardbookRepository.cardbookGenderLookup[b.gender])*aInvert; };
			function compare7(a, b) { return (cardbookDates.getDateForCompare(a, aIndex)*aInvert > cardbookDates.getDateForCompare(b, aIndex)*aInvert); };
			function compare8(a, b) { return (cardbookUtils.getCardValueByField(a, aIndex, false) - cardbookUtils.getCardValueByField(b, aIndex, false))*aInvert; };
			if (aIndex != -1) {
				if (aIndex == "name") {
					return aArray.sort(compare3);
				} else if (aIndex == "cardIcon") {
					return aArray.sort(compare4);
				} else if (aIndex == "gender") {
					return aArray.sort(compare6);
				} else if (aIndex == "bday" || aIndex == "anniversary" || aIndex == "deathdate" || aIndex == "rev") {
					return aArray.sort(compare7);
				} else if (aIndex.startsWith("X-") || aIndex == "ABName") {
					return aArray.sort(compare5);
				} else if (aIndex == "age") {
					return aArray.sort(compare8);
				} else {
					return aArray.sort(compare5);
				}
			} else {
				return aArray.sort(compare2);
			}
		},

		sortMultipleArrayByString: function (aArray, aIndex, aInvert) {
			if (Services.locale.getApplicationLocale) {
				var collator = Components.classes["@mozilla.org/intl/collation-factory;1"].getService(Components.interfaces.nsICollationFactory).CreateCollation(Services.locale.getApplicationLocale());
			} else {
				var collator = Components.classes["@mozilla.org/intl/collation-factory;1"].getService(Components.interfaces.nsICollationFactory).CreateCollation();
			}
			function compare(a, b) { return collator.compareString(0, a[aIndex], b[aIndex])*aInvert; };
			return aArray.sort(compare);
		},

		sortArrayByString: function (aArray, aInvert) {
			if (Services.locale.getApplicationLocale) {
				var collator = Components.classes["@mozilla.org/intl/collation-factory;1"].getService(Components.interfaces.nsICollationFactory).CreateCollation(Services.locale.getApplicationLocale());
			} else {
				var collator = Components.classes["@mozilla.org/intl/collation-factory;1"].getService(Components.interfaces.nsICollationFactory).CreateCollation();
			}
			function compare(a, b) { return collator.compareString(0, a, b)*aInvert; };
			return aArray.sort(compare);
		},

		sortArrayByNumber: function (aArray, aIndex, aInvert) {
			function compare1(a, b) { return (a[aIndex] - b[aIndex])*aInvert; };
			function compare2(a, b) { return (a - b)*aInvert; };
			if (aIndex != -1) {
				return aArray.sort(compare1);
			} else {
				return aArray.sort(compare2);
			}
		},

		arrayUnique2D: function (aArray) {
			for (var i=0; i<aArray.length; i++) {
				var listI = aArray[i];
				loopJ: for (var j=0; j<aArray.length; j++) {
					var listJ = aArray[j];
					if (listI === listJ) continue; //Ignore itself
					for (var k=listJ.length; k>=0; k--) {
						if (listJ[k] !== listI[k]) continue loopJ;
					}
					// At this point, their values are equal.
					aArray.splice(j, 1);
				}
			}
			return aArray;
		},

		splitLine: function (vString) {
			var lLineLength = 75;
			var lResult = "";
			while (vString.length) {
				if (lResult == "") {
					lResult = vString.substr(0, lLineLength);
					vString = vString.substr(lLineLength);
				} else {
					lResult = lResult + "\r\n " + vString.substr(0, lLineLength - 1);
					vString = vString.substr(lLineLength - 1);
				}
			}
			return lResult;
		},

		undefinedToBlank: function (vString1) {
			if (vString1 != null && vString1 !== undefined && vString1 != "") {
				return vString1;
			} else {
				return "";
			}
		},

		notNull: function (vArray1, vArray2) {
			var vString1 = vArray1.join("");
			if (vString1 != null && vString1 !== undefined && vString1 != "") {
				return vArray1;
			} else {
				return vArray2;
			}
		},

		appendArrayToVcardData: function (aInitialValue, aField, aVersion, aArray) {
			var aResultValue = aInitialValue;
			for (let i = 0; i < aArray.length; i++) {
				if (aArray[i][2] != null && aArray[i][2] !== undefined && aArray[i][2] != "") {
					if (cardbookUtils.getPrefBooleanFromTypes(aArray[i][1])) {
						if (aVersion == "4.0") {
							var myPrefValue = cardbookUtils.getPrefValueFromTypes(aArray[i][1], aVersion);
							if (myPrefValue != "") {
								var lString = "PREF=" + myPrefValue + ":";
							} else {
								var lString = "PREF=1:";
							}
						} else {
							var lString = "TYPE=PREF:";
						}
					} else {
						var lString = "";
					}
					aResultValue = this.appendToVcardData1(aResultValue, aArray[i][2] + "." + aField, false, lString + this.escapeArrays2(aArray[i][0]).join(";"));
					for (let j = 0; j < aArray[i][3].length; j++) {
						let tmpArray = aArray[i][3][j].split(":");
						aResultValue = this.appendToVcardData1(aResultValue, aArray[i][2] + "." + tmpArray[0], false, tmpArray[1]);
					}
				} else {
					var lString = "";
					if (cardbookUtils.getPrefBooleanFromTypes(aArray[i][1])) {
						if (aVersion == "4.0") {
							lString = "PREF=1;";
						} else {
							lString = "TYPE=PREF;";
						}
					}
					var myInputTypes = cardbookUtils.getOnlyTypesFromTypes(aArray[i][1]);
					for (let j = 0; j < myInputTypes.length; j++) {
						lString = lString + "TYPE=" + myInputTypes[j] + ";";
					}
					if (lString != "") {
						lString = lString.slice(0, -1);
						lString = lString + ":";
					}
					aResultValue = this.appendToVcardData1(aResultValue, aField, false, lString + this.escapeArrays2(aArray[i][0]).join(";"));
				}
			}
			return aResultValue;
		},

		appendToVcardData1: function (vString1, vString2, vBool1, vString3) {
			var lResult = "";
			if (vBool1) {
				lResult = vString1 + vString2 + "\r\n";
			} else {
				if (vString3 != null && vString3 !== undefined && vString3 != "") {
					if (vString2 != null && vString2 !== undefined && vString2 != "") {
						var lString4 = vString3.toUpperCase();
						if (lString4.indexOf("TYPE=") != -1 || lString4.indexOf("PREF") != -1) {
							lResult = vString1 + this.splitLine(vString2 + ";" + vString3) + "\r\n";
						} else {
							lResult = vString1 + this.splitLine(vString2 + ":" + vString3) + "\r\n";
						}
					} else {
						lResult = vString1 + this.splitLine(vString3) + "\r\n";
					}
				} else {
					lResult = vString1;
				}
			}
			return lResult;
		},

		appendToVcardData2: function (vString1, vString2, vBool1, vString3) {
			var lResult = "";
			if (vBool1) {
				lResult = vString1 + vString2 + "\r\n";
			} else {
				if (vString3 != null && vString3 !== undefined && vString3 != "") {
					if (vString2 != null && vString2 !== undefined && vString2 != "") {
						lResult = vString1 + this.splitLine(vString2 + ":" + vString3) + "\r\n";
					} else {
						lResult = vString1 + this.splitLine(vString3) + "\r\n";
					}
				} else {
					lResult = vString1;
				}
			}
			return lResult;
		},

		// for media
		appendToVcardData3: function (vString1, vString2, vString3) {
			var lResult = vString1;
			if (vString3 != null && vString3 !== undefined && vString3 != "") {
				lResult = lResult + this.splitLine(vString2 + vString3) + "\r\n";
			}
			return lResult;
		},

		escapeString: function (vString) {
			return vString.replace(/\\;/g,"@ESCAPEDSEMICOLON@").replace(/\\,/g,"@ESCAPEDCOMMA@");
		},

		escapeString1: function (vString) {
			return vString.replace(/\\\(/g,"@ESCAPEDLEFTPARENTHESIS@").replace(/\\\)/g,"@ESCAPEDRIGHTPARENTHESIS@").replace(/\\\|/g,"@ESCAPEDPIPE@"); 
		},

		escapeArray: function (vArray) {
			for (let i = 0; i<vArray.length; i++){
				if (vArray[i] && vArray[i] != ""){
					vArray[i] = vArray[i].replace(/\\;/g,"@ESCAPEDSEMICOLON@").replace(/\\,/g,"@ESCAPEDCOMMA@");
				}
			}
			return vArray;
		},
	
		replaceArrayComma: function (vArray) {
			vArrayNew = [];
			vArrayNew = JSON.parse(JSON.stringify(vArray));
			for (let i = 0; i<vArrayNew.length; i++){
				if (vArrayNew[i] && vArrayNew[i] != ""){
					vArrayNew[i] = vArrayNew[i].replace(/\\n/g,"\n").replace(/,/g,"\n");
				}
			}
			return vArrayNew;
		},
	
		escapeArrayComma: function (vArray) {
			vArrayNew = [];
			vArrayNew = JSON.parse(JSON.stringify(vArray));
			for (let i = 0; i<vArrayNew.length; i++){
				if (vArrayNew[i] && vArrayNew[i] != ""){
					vArrayNew[i] = vArrayNew[i].replace(/,/g,"@ESCAPEDCOMMA@").replace(/;/g,"@ESCAPEDSEMICOLON@");
				}
			}
			return vArrayNew;
		},
	
		unescapeArrayComma: function (vArray) {
			vArrayNew = [];
			vArrayNew = JSON.parse(JSON.stringify(vArray));
			for (let i = 0; i<vArrayNew.length; i++){
				if (vArrayNew[i] && vArrayNew[i] != ""){
					vArrayNew[i] = vArrayNew[i].replace(/@ESCAPEDCOMMA@/g,"\\,").replace(/@ESCAPEDSEMICOLON@/g,"\\;");
				}
			}
			return vArrayNew;
		},
	
		escapeStringSemiColon: function (vString) {
			return vString.replace(/;/g,"@ESCAPEDSEMICOLON@");
		},

		unescapeStringSemiColon: function (vString) {
			return vString.replace(/@ESCAPEDSEMICOLON@/g,"\\;");
		},

		unescapeString: function (vString) {
			return vString.replace(/@ESCAPEDSEMICOLON@/g,";").replace(/\\;/g,";").replace(/@ESCAPEDCOMMA@/g,",").replace(/\\,/g,",");
		},

		unescapeString1: function (vString) {
			return vString.replace(/@ESCAPEDLEFTPARENTHESIS@/g,"(").replace(/@ESCAPEDRIGHTPARENTHESIS@/g,")").replace(/@ESCAPEDPIPE@/g,"|");
		},

		unescapeArray: function (vArray) {
			for (let i = 0; i<vArray.length; i++){
				if (vArray[i] && vArray[i] != ""){
					vArray[i] = cardbookUtils.unescapeString(vArray[i]);
				}
			}
			return vArray;
		},
	
		escapeStrings: function (vString) {
			return vString.replace(/;/g,"\\;").replace(/,/g,"\\,").split("\n").join("\\n");
		},

		escapeArrays2: function (vArray) {
			vArrayNew = [];
			vArrayNew = JSON.parse(JSON.stringify(vArray));
			for (let i = 0; i<vArrayNew.length; i++){
				if (vArrayNew[i] && vArrayNew[i] != ""){
					vArrayNew[i] = this.escapeStrings(vArrayNew[i]);
				}
			}
			return vArrayNew;
		},

		cleanArray: function (vArray) {
			var newArray = [];
			for(let i = 0; i<vArray.length; i++){
				if (vArray[i] && vArray[i] != ""){
					newArray.push(vArray[i].trim());
				}
			}
			return newArray;
		},
		
		cleanArrayWithoutTrim: function (vArray) {
			var newArray = [];
			for(let i = 0; i<vArray.length; i++){
				if (vArray[i] && vArray[i] != ""){
					newArray.push(vArray[i]);
				}
			}
			return newArray;
		},
		
		parseArray: function (vArray) {
			var lTemp = "";
			for (let vArrayIndex = 0; vArrayIndex < vArray.length; vArrayIndex++) {
				if (vArrayIndex === 0) {
					lTemp = this.cleanArray(vArray[vArrayIndex]).join(" ");
				} else {
					lTemp = lTemp + "\n" + this.cleanArray(vArray[vArrayIndex]).join(" ");
				}
			}
			return lTemp;
		},
		
		cardToVcardData: function (vCard, aMediaConversion) {
			if (vCard.uid == "") {
				return "";
			}
			var vCardData = "";
			vCardData = this.appendToVcardData2(vCardData,"BEGIN:VCARD",true,"");
			vCardData = this.appendToVcardData2(vCardData,"VERSION",false,vCard.version);
			vCardData = this.appendToVcardData2(vCardData,"PRODID",false,vCard.prodid);
			vCardData = this.appendToVcardData2(vCardData,"UID",false,vCard.uid);
			vCardData = this.appendToVcardData2(vCardData,"CATEGORIES",false,this.unescapeArrayComma(this.escapeArrayComma(vCard.categories)).join(","));
			// FN required
			if (vCard.fn == "") {
				vCardData = vCardData + "FN:" + "\r\n";
			} else {
				vCardData = this.appendToVcardData2(vCardData,"FN",false,this.escapeStrings(vCard.fn));
			}
			// N required in 3.0
			if (vCard.version == "3.0") {
				vCardData = this.appendToVcardData2(vCardData,"N",false,this.escapeStrings(vCard.lastname) + ";" + this.escapeStrings(vCard.firstname) + ";" +
														this.escapeStrings(vCard.othername) + ";" + this.escapeStrings(vCard.prefixname) + ";" + this.escapeStrings(vCard.suffixname));
			} else if (!(vCard.lastname == "" && vCard.firstname == "" && vCard.othername == "" && vCard.prefixname == "" && vCard.suffixname == "")) {
				vCardData = this.appendToVcardData2(vCardData,"N",false,this.escapeStrings(vCard.lastname) + ";" + this.escapeStrings(vCard.firstname) + ";" +
														this.escapeStrings(vCard.othername) + ";" + this.escapeStrings(vCard.prefixname) + ";" + this.escapeStrings(vCard.suffixname));
			}
			vCardData = this.appendToVcardData2(vCardData,"NICKNAME",false,this.escapeStrings(vCard.nickname));
			vCardData = this.appendToVcardData2(vCardData,"SORT-STRING",false,vCard.sortstring);
			vCardData = this.appendToVcardData2(vCardData,"BDAY",false,vCard.bday);
			vCardData = this.appendToVcardData2(vCardData,"GENDER",false,vCard.gender);
			vCardData = this.appendToVcardData2(vCardData,"BIRTHPLACE",false,vCard.birthplace);
			vCardData = this.appendToVcardData2(vCardData,"ANNIVERSARY",false,vCard.anniversary);
			vCardData = this.appendToVcardData2(vCardData,"DEATHDATE",false,vCard.deathdate);
			vCardData = this.appendToVcardData2(vCardData,"DEATHPLACE",false,vCard.deathplace);
			vCardData = this.appendToVcardData2(vCardData,"TITLE",false,this.escapeStrings(vCard.title));
			vCardData = this.appendToVcardData2(vCardData,"ROLE",false,this.escapeStrings(vCard.role));
			vCardData = this.appendToVcardData2(vCardData,"ORG",false,vCard.org.replace(/,/g,"\\,"));

			vCardData = this.appendArrayToVcardData(vCardData, "EMAIL", vCard.version, vCard.email);
			vCardData = this.appendArrayToVcardData(vCardData, "TEL", vCard.version, vCard.tel);
			vCardData = this.appendArrayToVcardData(vCardData, "ADR", vCard.version, vCard.adr);
			vCardData = this.appendArrayToVcardData(vCardData, "IMPP", vCard.version, vCard.impp);
			vCardData = this.appendArrayToVcardData(vCardData, "URL", vCard.version, vCard.url);

			vCardData = this.appendToVcardData2(vCardData,"NOTE",false,this.escapeStrings(vCard.note));
			vCardData = this.appendToVcardData2(vCardData,"GEO",false,vCard.geo);
			vCardData = this.appendToVcardData2(vCardData,"MAILER",false,vCard.mailer);
			
			if (vCard.version == "4.0") {
				vCardData = this.appendToVcardData2(vCardData,"KIND",false,vCard.kind);
				for (let i = 0; i < vCard.member.length; i++) {
					vCardData = this.appendToVcardData2(vCardData,"MEMBER",false,vCard.member[i]);
				}
			}

			vCardData = this.appendToVcardData2(vCardData,"CLASS",false,vCard.class1);
			vCardData = this.appendToVcardData2(vCardData,"REV",false,vCard.rev);
			vCardData = this.appendToVcardData2(vCardData,"AGENT",false,vCard.agent);
			vCardData = this.appendToVcardData2(vCardData,"TZ",false,this.escapeStrings(vCard.tz));
			vCardData = this.appendToVcardData2(vCardData,"KEY",false,vCard.key);

			vCardData = this.appendToVcardData3(vCardData,"PHOTO",cardbookUtils.getMediaContentForCard(vCard, "photo", aMediaConversion));
			vCardData = this.appendToVcardData3(vCardData,"LOGO",cardbookUtils.getMediaContentForCard(vCard, "logo", aMediaConversion));
			vCardData = this.appendToVcardData3(vCardData,"SOUND",cardbookUtils.getMediaContentForCard(vCard, "sound", aMediaConversion));
			
			for (let i = 0; i < vCard.others.length; i++) {
				vCardData = this.appendToVcardData2(vCardData,"",false,vCard.others[i]);
			}

			vCardData = this.appendToVcardData2(vCardData,"END:VCARD",true,"");

			return vCardData;
		},

		getvCardForEmail: function(aCard) {
			var myTempCard = new cardbookCardParser();
			cardbookUtils.cloneCard(aCard, myTempCard);
			function filterArray(element) {
				return (element.search(/^X-THUNDERBIRD-MODIFICATION:/) == -1 &&
							element.search(/^X-THUNDERBIRD-ETAG:/) == -1);
			}
			myTempCard.others = myTempCard.others.filter(filterArray);
			myTempCard.rev = "";
			var cardContent = cardbookUtils.cardToVcardData(myTempCard, true);
			myTempCard = null;
			return cardContent;
		},

		// to avoid passing technical fields to server
		// X-THUNDERBIRD-MODIFICATION is removed before so no need to remove it here
		getvCardForServer: function(aCard) {
			var myTempCard = new cardbookCardParser();
			cardbookUtils.cloneCard(aCard, myTempCard);
			function filterArray(element) {
				return (element.search(/^X-THUNDERBIRD-ETAG:/) == -1);
			}
			myTempCard.others = myTempCard.others.filter(filterArray);
			var cardContent = cardbookUtils.cardToVcardData(myTempCard, true);
			myTempCard = null;
			return cardContent;
		},

		getMediaContentForCard: function(aCard, aType, aMediaConversion) {
			try {
				var result = "";
				if (aMediaConversion) {
					if (aCard[aType].URI != null && aCard[aType].URI !== undefined && aCard[aType].URI != "") {
						result = ";VALUE=URI:" + aCard[aType].URI;
					} else if (aCard[aType].localURI != null && aCard[aType].localURI !== undefined && aCard[aType].localURI != "") {
						result = ";VALUE=URI:" + aCard[aType].localURI;
						var myFileURI = Services.io.newURI(aCard[aType].localURI, null, null);
						var content = btoa(cardbookSynchronization.getFileBinary(myFileURI));
						if (aCard.version === "4.0") {
							if (aCard[aType].extension != "") {
								result = ":DATA:IMAGE/" + aCard[aType].extension.toUpperCase() + ";BASE64," + content;
							} else {
								result = ":BASE64," + content;
							}
						} else if (aCard.version === "3.0") {
							if (aCard[aType].extension != "") {
								result = ";ENCODING=B;TYPE=" + aCard[aType].extension.toUpperCase() + ":" + content;
							} else {
								result = ";ENCODING=B:" + content;
							}
						}
					}
				} else {
					if (aCard[aType].URI != null && aCard[aType].URI !== undefined && aCard[aType].URI != "") {
						result = ";VALUE=URI:" + aCard[aType].URI;
					} else if (aCard[aType].localURI != null && aCard[aType].localURI !== undefined && aCard[aType].localURI != "") {
						result = ";VALUE=URI:" + aCard[aType].localURI;
					}
				}
				return result;
			}
			catch (e) {
				wdw_cardbooklog.updateStatusProgressInformation("cardbookUtils.getMediaContentForCard error : " + e, "Error");
			}
		},

		getDisplayedName: function(aCard, aDirPrefId, aNewN, aNewOrg) {
			aCard.fn = cardbookUtils.getDisplayedNameFromFormula(aDirPrefId, aNewN, aNewOrg);
			if (aCard.fn == "") {
				cardbookUtils.getDisplayedNameFromRest(aCard);
			}
		},

		getDisplayedNameFromRest: function(aCard) {
			for (var i in cardbookRepository.multilineFields) {
				let myType = cardbookRepository.multilineFields[i];
				if (aCard[myType][0]) {
					aCard.fn = aCard[myType][0][0][0];
					if (aCard.fn != "") {
						return;
					}
				}
			}
			var fieldsList = [ 'personal', 'org' ];
			for (var i in fieldsList) {
				for (var j in cardbookRepository.allColumns[fieldsList[i]]) {
					if (aCard[cardbookRepository.allColumns[fieldsList[i]][j]] && aCard[cardbookRepository.allColumns[fieldsList[i]][j]] != "") {
						aCard.fn = aCard[cardbookRepository.allColumns[fieldsList[i]][j]];
						return;
					}
				}
			}
		},

		getDisplayedNameFromFormula: function(aDirPrefId, aNewN, aNewOrg) {
			var result =  "";
			var myFnFormula = cardbookPreferences.getFnFormula(aDirPrefId);
			var orgStructure = cardbookPreferences.getStringPref("extensions.cardbook.orgStructure");
			var myOrg = aNewOrg[0];
			if (orgStructure != "") {
				var myOrgArray = cardbookUtils.unescapeArray(cardbookUtils.escapeString(myOrg).split(";"));
				var myOrgStructureArray = cardbookUtils.unescapeArray(cardbookUtils.escapeString(orgStructure).split(";"));
				for (var i = myOrgArray.length; i < myOrgStructureArray.length; i++) {
					myOrgArray.push("");
				}
			} else {
				var myOrgArray = [cardbookUtils.unescapeString(cardbookUtils.escapeString(myOrg))];
			}
			var myArray = [];
			myArray = myArray.concat(aNewN);
			myArray = myArray.concat(myOrgArray);
			myArray = myArray.concat(aNewOrg[1]);
			myArray = myArray.concat(aNewOrg[2]);
			result = cardbookUtils.getStringFromFormula(myFnFormula, myArray);
			return result.trim();
		},

		getStringFromFormula: function(aFormula, aArray) {
			var finalResult = "";
			var myEscapedFormula = cardbookUtils.escapeString1(aFormula);
			for (var i = 1; i < aArray.length+1; i++) {
				if (myEscapedFormula.indexOf("{{" + i + "}}") >= 0) {
					var myRegExp = new RegExp("\\{\\{" + i + "\\}\\}", "g");
					myEscapedFormula = myEscapedFormula.replace(myRegExp, aArray[i-1]);
				}
			}
			var myFormulaArray = myEscapedFormula.split(')');
			for (var i = 0; i < myFormulaArray.length; i++) {
				var block = myFormulaArray[i].replace(/^\(/, "");
				var blockArray = block.split('|');
				if (blockArray.length == 1) {
					finalResult = finalResult + blockArray[0];
				} else if (blockArray.length == 2) {
					if (blockArray[0].trim()) {
						finalResult = finalResult + blockArray[0];
					} else {
						finalResult = finalResult + blockArray[1];
					}
				} else if (blockArray.length == 3) {
					if (blockArray[0].toUpperCase() == blockArray[1].toUpperCase()) {
						finalResult = finalResult + blockArray[2];
					}
				} else {
					if ("*" == blockArray[1]) {
						if (blockArray[0].toUpperCase().includes(blockArray[2].toUpperCase())) {
							finalResult = finalResult + blockArray[3];
						} else if (blockArray[4]) {
							finalResult = finalResult + blockArray[4];
						}
					} else if ("^" == blockArray[1]) {
						if (blockArray[0].toUpperCase().startsWith(blockArray[2].toUpperCase())) {
							finalResult = finalResult + blockArray[3];
						} else if (blockArray[4]) {
							finalResult = finalResult + blockArray[4];
						}
					} else if ("$" == blockArray[1]) {
						if (blockArray[0].toUpperCase().endsWith(blockArray[2].toUpperCase())) {
							finalResult = finalResult + blockArray[3];
						} else if (blockArray[4]) {
							finalResult = finalResult + blockArray[4];
						}
					} else  {
						if (blockArray[0].toUpperCase() == blockArray[1].toUpperCase()) {
							finalResult = finalResult + blockArray[2];
						} else {
							finalResult = finalResult + blockArray[3];
						}
					}
				}
			}
			return cardbookUtils.unescapeString1(finalResult);
		},

		parseLists: function(aCard, aMemberLines, aKindValue) {
			if (aCard.version == "4.0") {
				aCard.member = JSON.parse(JSON.stringify(aMemberLines));
				if (aKindValue != null && aKindValue !== undefined && aKindValue != "") {
					aCard.kind = aKindValue;
				} else {
					aCard.kind = "group";
				}
			} else if (aCard.version == "3.0") {
				var kindCustom = cardbookPreferences.getStringPref("extensions.cardbook.kindCustom");
				var memberCustom = cardbookPreferences.getStringPref("extensions.cardbook.memberCustom");
				for (var i = 0; i < aCard.others.length; i++) {
					localDelim1 = aCard.others[i].indexOf(":",0);
					if (localDelim1 >= 0) {
						var header = aCard.others[i].substr(0,localDelim1);
						var trailer = aCard.others[i].substr(localDelim1+1,aCard.others[i].length);
						if (header == kindCustom || header == memberCustom) {
							aCard.others.splice(i, 1);
							i--;
							continue;
						}
					}
				}
				for (var i = 0; i < aMemberLines.length; i++) {
					if (i === 0) {
						if (aKindValue != null && aKindValue !== undefined && aKindValue != "") {
							aCard.others.push(kindCustom + ":" + aKindValue);
						} else {
							aCard.others.push(kindCustom + ":group");
						}
					}
					aCard.others.push(memberCustom + ":" + aMemberLines[i]);
				}
			}
		},

		clearCard: function () {
			var fieldArray = [ "fn", "lastname", "firstname", "othername", "prefixname", "suffixname", "nickname", "gender",
								"bday", "birthplace", "anniversary", "deathdate", "deathplace", "mailer", "geo", "sortstring", "class1", "tz",
								"agent", "key", "prodid", "uid", "version", "dirPrefId", "cardurl", "rev", "etag", "others", "vcard",
								"photolocalURI", "logolocalURI", "soundlocalURI", "photoURI", "logoURI", "soundURI" ];
			for (var i = 0; i < fieldArray.length; i++) {
				if (document.getElementById(fieldArray[i] + 'TextBox')) {
					document.getElementById(fieldArray[i] + 'TextBox').value = "";
				}
			}
			var fieldArray = [ "note" ];
			for (var i = 0; i < fieldArray.length; i++) {
				if (document.getElementById(fieldArray[i] + 'modernTextBox')) {
					document.getElementById(fieldArray[i] + 'modernTextBox').value = "";
				}
				if (document.getElementById(fieldArray[i] + 'classicalTextBox')) {
					document.getElementById(fieldArray[i] + 'classicalTextBox').value = "";
				}
			}

			cardbookElementTools.deleteRows('orgRows');
			
			// need to remove the Custom from Pers
			// for the Org, everything is cleared out
			var aListRows = document.getElementById('persRows');
			var j = aListRows.childNodes.length;
			for (var i = 0; i < j; i++) {
				if (document.getElementById('customField' + i + 'persRow')) {
					aListRows.removeChild(document.getElementById('customField' + i + 'persRow'));
				}
			}

			wdw_imageEdition.clearImageCard();
			cardbookElementTools.deleteRows('addedCardsGroupbox');
			cardbookElementTools.deleteRows('mailPopularityGroupbox');
		},

		displayCard: function (aCard, aReadOnly, aFollowLink) {
			var fieldArray = [ "fn", "lastname", "firstname", "othername", "prefixname", "suffixname", "nickname",
								"birthplace", "deathplace", "mailer", "geo", "sortstring",
								"class1", "tz", "agent", "key", "prodid", "uid", "version", "dirPrefId", "cardurl", "etag" ];
			for (var i = 0; i < fieldArray.length; i++) {
				if (document.getElementById(fieldArray[i] + 'TextBox') && aCard[fieldArray[i]]) {
					document.getElementById(fieldArray[i] + 'TextBox').value = aCard[fieldArray[i]];
					if (aReadOnly) {
						document.getElementById(fieldArray[i] + 'TextBox').setAttribute('readonly', 'true');
					} else {
						document.getElementById(fieldArray[i] + 'TextBox').removeAttribute('readonly');
					}
				}
			}
			var fieldArray = [ "bday", "anniversary", "deathdate", "rev" ];
			for (var i = 0; i < fieldArray.length; i++) {
				if (document.getElementById(fieldArray[i] + 'TextBox') && aCard[fieldArray[i]]) {
					if (aReadOnly) {
						document.getElementById(fieldArray[i] + 'TextBox').value = cardbookDates.getFormattedDateForCard(aCard, fieldArray[i]);
						document.getElementById(fieldArray[i] + 'TextBox').setAttribute('readonly', 'true');
					} else {
						var myDateFormat = cardbookRepository.getDateFormat(aCard.dirPrefId, aCard.version);
						document.getElementById(fieldArray[i] + 'TextBox').value = cardbookDates.getDateStringFromVCardDate(aCard[fieldArray[i]], myDateFormat);
						document.getElementById(fieldArray[i] + 'TextBox').removeAttribute('readonly');
					}
				}
			}
			if (aCard.gender != "") {
				document.getElementById('genderTextBox').value = cardbookRepository.cardbookGenderLookup[aCard.gender];
				if (aReadOnly) {
					document.getElementById('genderTextBox').setAttribute('readonly', 'true');
				} else {
					document.getElementById('genderTextBox').removeAttribute('readonly');
				}
			}

			if (aReadOnly) {
				var contextualGroupboxes = [ "fnGroupbox", "persBox", "orgBox" ];
				for (contextualGroupbox of contextualGroupboxes) {
					if (document.getElementById(contextualGroupbox)) {
						document.getElementById(contextualGroupbox).addEventListener("popupshowing", cardbookRichContext.loadCopyContext, true);
					}
				}
			}
            
			var myRemainingOthers = [];
			myRemainingOthers = cardbookTypes.constructCustom(aReadOnly, 'pers', aCard.others);
			
			cardbookTypes.constructOrg(aReadOnly, aCard.org, aCard.title, aCard.role);
			myRemainingOthers = cardbookTypes.constructCustom(aReadOnly, 'org', myRemainingOthers);
            
			var fieldArray = [ [ "photo", "localURI" ] , [ "photo", "URI" ], [ "logo", "localURI" ] , [ "logo", "URI" ], [ "sound", "localURI" ] , [ "sound", "URI" ] ];
			for (var i = 0; i < fieldArray.length; i++) {
				if (document.getElementById(fieldArray[i][0] + fieldArray[i][1] + 'TextBox')) {
					document.getElementById(fieldArray[i][0] + fieldArray[i][1] + 'TextBox').value = aCard[fieldArray[i][0]][fieldArray[i][1]];
					if (aReadOnly) {
						document.getElementById(fieldArray[i][0] + fieldArray[i][1] + 'TextBox').setAttribute('readonly', 'true');
					} else {
						document.getElementById(fieldArray[i][0] + fieldArray[i][1] + 'TextBox').removeAttribute('readonly');
					}
				}
			}
			
			wdw_imageEdition.displayImageCard(aCard, !aReadOnly);
			wdw_cardEdition.display40(aCard.version, aReadOnly);

			var myNoteArray = aCard.note.split("\n");
			var myEvents = cardbookUtils.getCardEvents(myNoteArray, myRemainingOthers);
			if (aCard.isAList) {
				if (aReadOnly) {
					cardbookTypes.loadStaticList(aCard, aFollowLink);
				} else {
					wdw_cardEdition.displayLists(aCard);
				}
			} else {
				cardbookElementTools.deleteRowsAllTypes();
				for (var i in cardbookRepository.multilineFields) {
					let myType = cardbookRepository.multilineFields[i];
					if (aReadOnly) {
						if (aCard[myType].length > 0) {
							cardbookTypes.constructStaticRows(aCard.dirPrefId, myType, aCard[myType], aCard.version, aFollowLink);
						}
					} else {
						if (myType == "impp") {
							cardbookTypes.loadIMPPs(aCard[myType]);
						}
						cardbookTypes.constructDynamicRows(myType, aCard[myType], aCard.version);
					}
				}
				if (aReadOnly) {
					cardbookTypes.constructStaticEventsRows(aCard.dirPrefId, myEvents.result, aCard.version);
				} else {
					cardbookTypes.constructDynamicEventsRows(aCard.dirPrefId, "event", myEvents.result, aCard.version);
				}
			}
			
			document.getElementById('othersTextBox').value = myEvents.remainingOthers.join("\n");
			if (document.getElementById('othersTextBox')) {
				if (aReadOnly) {
					document.getElementById('othersTextBox').setAttribute('readonly', 'true');
				} else {
					document.getElementById('othersTextBox').removeAttribute('readonly');
				}
			}
			if (aReadOnly) {
				var panesView = cardbookPreferences.getStringPref("extensions.cardbook.panesView");
				if (document.getElementById('note' + panesView + 'TextBox')) {
					var myNoteBox = document.getElementById('note' + panesView + 'TextBox');
				} else if (document.getElementById('noteTextBox')) {
					var myNoteBox = document.getElementById('noteTextBox');
				}
				if (myNoteBox) {
					myNoteBox.value = myEvents.remainingNote.join("\n");
					myNoteBox.setAttribute('readonly', 'true');
					var re = /[\n\u0085\u2028\u2029]|\r\n?/;
					var noteArray = myEvents.remainingNote.join("\n").split(re);
					myNoteBox.setAttribute('rows', noteArray.length);
				}
			} else {
				document.getElementById('noteTextBox').value = myEvents.remainingNote.join("\n");
				if (aReadOnly) {
					document.getElementById('noteTextBox').setAttribute('readonly', 'true');
				} else {
					document.getElementById('noteTextBox').removeAttribute('readonly');
				}
			}
			cardbookTypes.loadMailPopularity(aCard, aReadOnly);
		},

		adjustFields: function () {
			var nullableFields = {fn: [ 'fn' ],
									pers: [ 'lastname', 'firstname', 'othername', 'prefixname', 'suffixname', 'nickname', 'bday', 'gender', 'birthplace', 'anniversary', 'deathdate', 'deathplace' ],
									categories: [ 'categories' ],
									note: [ 'note' ],
									misc: [ 'mailer', 'geo', 'sortstring', 'class1', 'tz', 'agent', 'key', 'photolocalURI', 'photoURI', 'logolocalURI', 'logoURI', 'soundlocalURI', 'soundURI' ],
									tech: [ 'dirPrefId', 'version', 'prodid', 'uid', 'cardurl', 'rev', 'etag' ],
									others: [ 'others' ],
									vcard: [ 'vcard' ],
									};
			for (var i in nullableFields) {
				var found = false;
				var found1 = false;
				var found2 = false;
				for (var j = 0; j < nullableFields[i].length; j++) {
					var row = document.getElementById(nullableFields[i][j] + 'Row');
					var textbox = document.getElementById(nullableFields[i][j] + 'TextBox');
					var textbox1 = document.getElementById(nullableFields[i][j] + 'classicalTextBox');
					var textbox2 = document.getElementById(nullableFields[i][j] + 'modernTextBox');
					var label = document.getElementById(nullableFields[i][j] + 'Label');
					if (textbox) {
						var myTestValue = "";
						if (textbox.value) {
							myTestValue = textbox.value;
						} else {
							myTestValue = textbox.getAttribute('value');
						}
						if (myTestValue != "") {
							if (row) {
								row.removeAttribute('hidden');
							}
							if (textbox) {
								textbox.removeAttribute('hidden');
							}
							if (label) {
								label.removeAttribute('hidden');
							}
							found = true;
						} else {
							if (row) {
								row.setAttribute('hidden', 'true');
							}
							if (textbox) {
								textbox.setAttribute('hidden', 'true');
							}
							if (label) {
								label.setAttribute('hidden', 'true');
							}
						}
					}
					if (textbox1) {
						var myTestValue = "";
						if (textbox1.value) {
							myTestValue = textbox1.value;
						} else {
							myTestValue = textbox1.getAttribute('value');
						}
						if (myTestValue != "") {
							if (row) {
								row.removeAttribute('hidden');
							}
							if (textbox1) {
								textbox1.removeAttribute('hidden');
							}
							if (label) {
								label.removeAttribute('hidden');
							}
							found1 = true;
						} else {
							if (row) {
								row.setAttribute('hidden', 'true');
							}
							if (textbox1) {
								textbox1.setAttribute('hidden', 'true');
							}
							if (label) {
								label.setAttribute('hidden', 'true');
							}
						}
					}
					if (textbox2) {
						var myTestValue = "";
						if (textbox2.value) {
							myTestValue = textbox2.value;
						} else {
							myTestValue = textbox2.getAttribute('value');
						}
						if (myTestValue != "") {
							if (row) {
								row.removeAttribute('hidden');
							}
							if (textbox2) {
								textbox2.removeAttribute('hidden');
							}
							if (label) {
								label.removeAttribute('hidden');
							}
							found2 = true;
						} else {
							if (row) {
								row.setAttribute('hidden', 'true');
							}
							if (textbox2) {
								textbox2.setAttribute('hidden', 'true');
							}
							if (label) {
								label.setAttribute('hidden', 'true');
							}
						}
					}
				}
				if (cardbookRepository.customFields[i]) {
					for (var j = 0; j < cardbookRepository.customFields[i].length; j++) {
						if (document.getElementById('customField' + cardbookRepository.customFields[i][j][2] + i + 'TextBox')) {
							if (document.getElementById('customField' + cardbookRepository.customFields[i][j][2] + i + 'TextBox').value != "") {
								found = true;
							}
						}
					}
				}
				var groupbox = document.getElementById(i + 'Groupbox');
				if (groupbox) {
					if (found) {
						groupbox.removeAttribute('hidden');
					} else {
						groupbox.setAttribute('hidden', 'true');
					}
				}
				var groupbox1 = document.getElementById(i + 'classicalGroupbox');
				if (groupbox1) {
					if (found1) {
						groupbox1.removeAttribute('hidden');
					} else {
						groupbox1.setAttribute('hidden', 'true');
					}
				}
				var groupbox2 = document.getElementById(i + 'modernGroupbox');
				if (groupbox2) {
					if (found2) {
						groupbox2.removeAttribute('hidden');
					} else {
						groupbox2.setAttribute('hidden', 'true');
					}
				}
			}
			
			if (document.getElementById('categoriesclassicalRow')) {
				var groupbox = document.getElementById('categoriesclassicalGroupbox');
				if (document.getElementById('categoriesclassicalRow').childElementCount != "0") {
					groupbox.removeAttribute('hidden');
				} else {
					groupbox.setAttribute('hidden', 'true');
				}
			}
			if (document.getElementById('categoriesmodernGroupbox')) {
				var groupbox = document.getElementById('categoriesmodernGroupbox');
				if (document.getElementById('categoriesmodernRow').childElementCount != "0") {
					groupbox.removeAttribute('hidden');
				} else {
					groupbox.setAttribute('hidden', 'true');
				}
			}
			var groupbox = document.getElementById('orgGroupbox');
			if (document.getElementById('orgRows').childElementCount != "0") {
				groupbox.removeAttribute('hidden');
			} else {
				groupbox.setAttribute('hidden', 'true');
			}
		},

		setCalculatedFieldsWithoutRev: function(aCard) {
			aCard.isAList = cardbookUtils.isMyCardAList(aCard);
			if (!aCard.isAList) {
				aCard.emails = cardbookUtils.getPrefAddressFromCard(aCard, "email", cardbookRepository.preferEmailPref);
			}
			if (aCard.dirPrefId != "" && aCard.uid != "") {
				aCard.cbid = aCard.dirPrefId + "::" + aCard.uid;
			}
			if (aCard.prodid == "") {
				aCard.prodid = cardbookRepository.prodid;
			}
		},

		setCalculatedFields: function(aCard) {
			cardbookUtils.setCalculatedFieldsWithoutRev(aCard);
			cardbookUtils.updateRev(aCard);
		},

		convertVCard: function (aCard, aTargetName, aTargetVersion, aDateFormatSource, aDateFormatTarget) {
			var converted = false;
			// basic fields
			if (aCard.version != aTargetVersion) {
				converted = true;
				aCard.version = aTargetVersion;
				for (let newField of cardbookRepository.newFields) {
					let oldField = 'X-' + newField.toUpperCase();
					if (aTargetVersion == "3.0") {
						if (aCard[newField] != "") {
							aCard.others.push(oldField + ":" + aCard[newField]);
							if (!cardbookRepository.possibleCustomFields[oldField].add && !cardbookRepository.possibleCustomFields[oldField].added) {
								cardbookRepository.possibleCustomFields[oldField].add = true;
							}
							aCard[newField] = "";
						}
					} else if (aTargetVersion == "4.0") {
						for (let k = 0; k < aCard.others.length; k++) {
							if (aCard.others[k].startsWith(oldField + ":")) {
								let newFieldRegExp = new RegExp("^" + oldField + ":");
								aCard[newField] = aCard.others[k].replace(newFieldRegExp, "");
								aCard.others.splice(k,1);
								break;
							}
						}
					}
				}
	
				// lists
				let kindCustom = cardbookPreferences.getStringPref("extensions.cardbook.kindCustom");
				let memberCustom = cardbookPreferences.getStringPref("extensions.cardbook.memberCustom");
				if (aCard.isAList) {
					if (aTargetVersion == "3.0") {
						cardbookUtils.parseLists(aCard, aCard.member, aCard.kind);
						aCard.member = "";
						aCard.kind = "";
					} else if (aTargetVersion == "4.0") {
						let myMembers = [];
						let myGroup = "";
						for (let j = 0; j < aCard.others.length; j++) {
							if (aCard.others[j].startsWith(memberCustom + ":")) {
								let myFieldRegExp = new RegExp("^" + memberCustom + ":");
								myMembers.push(aCard.others[j].replace(myFieldRegExp, ""));
								aCard.others.splice(j,1);
								j--;
							} else if (aCard.others[j].startsWith(kindCustom + ":")) {
								let myFieldRegExp = new RegExp("^" + kindCustom + ":");
								myGroup = aCard.others[j].replace(myFieldRegExp, "");
								aCard.others.splice(j,1);
								j--;
							}
						}
						cardbookUtils.parseLists(aCard, myMembers, myGroup);
					}
				}
			}
			// date fields
			if (aDateFormatSource != aDateFormatTarget) {
				if (cardbookDates.convertCardDate(aCard, aTargetName, aDateFormatSource, aDateFormatTarget)) {
					converted = true;
				}
			}
			cardbookUtils.setCalculatedFields(aCard);
			return converted;
		},

		cloneCard: function(sourceCard, targetCard) {
			targetCard.dirPrefId = sourceCard.dirPrefId;
			targetCard.cardurl = sourceCard.cardurl;
			targetCard.etag = sourceCard.etag;
	
			targetCard.lastname = sourceCard.lastname;
			targetCard.firstname = sourceCard.firstname;
			targetCard.othername = sourceCard.othername;
			targetCard.prefixname = sourceCard.prefixname;
			targetCard.suffixname = sourceCard.suffixname;
			targetCard.fn = sourceCard.fn;
			targetCard.nickname = sourceCard.nickname;
			targetCard.bday = sourceCard.bday;
			targetCard.gender = sourceCard.gender;
			targetCard.birthplace = sourceCard.birthplace;
			targetCard.anniversary = sourceCard.anniversary;
			targetCard.deathdate = sourceCard.deathdate;
			targetCard.deathplace = sourceCard.deathplace;

			targetCard.adr = JSON.parse(JSON.stringify(sourceCard.adr));
			targetCard.tel = JSON.parse(JSON.stringify(sourceCard.tel));
			targetCard.email = JSON.parse(JSON.stringify(sourceCard.email));
			targetCard.url = JSON.parse(JSON.stringify(sourceCard.url));
			targetCard.impp = JSON.parse(JSON.stringify(sourceCard.impp));
			targetCard.categories = JSON.parse(JSON.stringify(sourceCard.categories));

			targetCard.mailer = sourceCard.mailer;
			targetCard.tz = sourceCard.tz;
			targetCard.geo = sourceCard.geo;
			targetCard.title = sourceCard.title;
			targetCard.role = sourceCard.role;
			targetCard.agent = sourceCard.agent;
			targetCard.org = sourceCard.org;
			targetCard.note = sourceCard.note;
			targetCard.prodid = sourceCard.prodid;
			targetCard.sortstring = sourceCard.sortstring;
			targetCard.uid = sourceCard.uid;

			targetCard.member = JSON.parse(JSON.stringify(sourceCard.member));
			targetCard.kind = sourceCard.kind;

			targetCard.photo = JSON.parse(JSON.stringify(sourceCard.photo));
			targetCard.logo = JSON.parse(JSON.stringify(sourceCard.logo));
			targetCard.sound = JSON.parse(JSON.stringify(sourceCard.sound));

			targetCard.version = sourceCard.version;
			targetCard.class1 = sourceCard.class1;
			targetCard.key = sourceCard.key;

			targetCard.updated = sourceCard.updated;
			targetCard.created = sourceCard.created;
			targetCard.deleted = sourceCard.deleted;

			targetCard.others = JSON.parse(JSON.stringify(sourceCard.others));
			
			cardbookUtils.setCalculatedFields(targetCard);
		},

		// not possible to include prefs for ADR field
		getCardValueByField: function(aCard, aField, aIncludePref) {
			var result = [];
			if (aField.indexOf(".") > 0) {
				var myFieldArray = aField.split(".");
				var myField = myFieldArray[0];
				var myPosition = myFieldArray[1];
				if (myField == "org") {
					var orgStructure = cardbookPreferences.getStringPref("extensions.cardbook.orgStructure");
					if (orgStructure != "") {
						var myOrgValue = cardbookUtils.unescapeArray(cardbookUtils.escapeString(aCard[myField]).split(";"));
						result.push(myOrgValue[myPosition]);
					} else {
						result.push(aCard[myField]);
					}
				} else {
					var myType = myFieldArray[2];
					if (myType == "all") {
						if (aCard[myField]) {
							for (var i = 0; i < aCard[myField].length; i++) {
								if (aCard[myField][i][0][myPosition] != "") {
									result.push(aCard[myField][i][0][myPosition]);
								}
							}
						}
					} else if (myType == "array") {
						if (aCard[myField].length != 0) {
							result = result.concat(aCard[myField]);
						}
					} else {
						if (aCard[myField]) {
							var ABType = cardbookPreferences.getType(aCard.dirPrefId);
							var ABTypeFormat = cardbookRepository.getABTypeFormat(ABType);
							for (var i = 0; i < aCard[myField].length; i++) {
								if (myType == "notype") {
									if (aCard[myField][i][1].length == 0 && aCard[myField][i][3].length == 0 && aCard[myField][i][2] == "") {
										result.push(aCard[myField][i][0][myPosition]);
									}
								} else {
									if (aCard[myField][i][3].length != 0 && aCard[myField][i][2] != "") {
										let found = false;
										for (var j = 0; j < aCard[myField][i][3].length; j++) {
											let tmpArray = aCard[myField][i][3][j].split(":");
											if (tmpArray[0] == "X-ABLABEL") {
												var myInputTypes = [ tmpArray[1] ];
												found = true;
												break;
											}
										}
										if (!found) {
											var myInputTypes = cardbookUtils.getOnlyTypesFromTypes(aCard[myField][i][1]);
										}
									} else {
										var myInputTypes = cardbookUtils.getOnlyTypesFromTypes(aCard[myField][i][1]);
									}
									if (cardbookTypes.isMyCodePresent(myField, myType, ABTypeFormat, myInputTypes)) {
										if (aIncludePref && myField!= "adr" && cardbookUtils.getPrefBooleanFromTypes(aCard[myField][i][1])) {
											result.push(cardbookRepository.prefCSVPrefix + aCard[myField][i][0][myPosition]);
										} else {
											result.push(aCard[myField][i][0][myPosition]);
										}
									}
								}
							}
						}
					}
				}
			} else if (aField == "age") {
				result.push(cardbookDates.getAge(aCard));
			} else if (aField == "ABName") {
				result.push(cardbookPreferences.getName(aCard.dirPrefId));
			} else {
				if (aCard[aField]) {
					result.push(aCard[aField]);
				} else {
					for (var i = 0; i < aCard.others.length; i++) {
						var othersTempArray = aCard.others[i].split(":");
						if (aField == othersTempArray[0]) {
							result.push(othersTempArray[1]);
							break;
						}
					}
				}
			}
			return result;
		},

		setCardValueByField: function(aCard, aField, aValue) {
			aValue = aValue.replace(/^\"|\"$/g, "").trim();
			if (aValue == "") {
				return;
			} else if (aField == "blank") {
				return;
			} else if (aField.indexOf(".") > 0) {
				var myFieldArray = aField.split(".");
				var myField = myFieldArray[0];
				var myPosition = myFieldArray[1];
				var myType = myFieldArray[2];
				if (aCard[myField]) {
					// adr may only have one value and one type
					if (myField == "adr") {
						var myType2 = "";
						if (myType != "notype") {
							for (var j = 0; j < cardbookRepository.cardbookCoreTypes["CARDDAV"][myField].length; j++) {
								if (cardbookRepository.cardbookCoreTypes["CARDDAV"][myField][j][0] == myType) {
									var myCode = cardbookRepository.cardbookCoreTypes["CARDDAV"][myField][j][1].split(";");
									myType2 = myCode[0];
									break;
								}
							}
						}
						var found = false;
						for (var i = 0; i < aCard[myField].length; i++) {
							myTypes = cardbookUtils.getOnlyTypesFromTypes(aCard[myField][i][1]);
							if (myTypes.length == 0 && myType == "notype") {
								aCard[myField][i][0][myPosition] = aValue;
								found = true;
								break;
							} else {
								for (var j = 0; j < myTypes.length; j++) {
									if (myType2.toLowerCase() == myTypes[j].toLowerCase()) {
										aCard[myField][i][0][myPosition] = aValue;
										found = true;
										break;
									}
								}
							}
						}
						if (!found) {
							if (myType != "notype") {
								aCard[myField].push([ ["", "", "", "", "", "", ""], ["TYPE=" + myType2], "", [] ]);
							} else {
								aCard[myField].push([ ["", "", "", "", "", "", ""], [], "", [] ]);
							}
							aCard[myField][i][0][myPosition] = aValue;
						} else {
							// now merge the types if possible
							var valueArray = [];
							for (var i = 0; i < aCard[myField].length; i++) {
								valueArray.push([i, aCard[myField][i][0].join()]);
							}
							var found = false;
							if (valueArray.length > 1) {
								for (var i = 0; i < valueArray.length; i++) {
									for (var j = i+1; j < valueArray.length; j++) {
										if (valueArray[i][1] == valueArray[j][1]) {
											aCard[myField][valueArray[i][0]][1] = aCard[myField][valueArray[i][0]][1].concat(aCard[myField][valueArray[j][0]][1]);
											aCard[myField][valueArray[i][0]][1] = cardbookRepository.arrayUnique(aCard[myField][valueArray[i][0]][1]);
											valueArray.splice(j, 1);
											aCard[myField].splice(j, 1);
											j--;
										}
									}
								}
							}
							
						}
					} else if (myField == "categories") {
						aCard[myField] = cardbookUtils.unescapeArray(cardbookUtils.escapeString(aValue).split(","));
					// these fields may have multiples values and multiples types
					} else {
						var re = /[\n\u0085\u2028\u2029]|\r\n?/;
						var aValueArray = aValue.split(re);
						for (var i = 0; i < aValueArray.length; i++) {
							var myPref = false;
							if (aValueArray[i].slice(0, 2) == cardbookRepository.prefCSVPrefix) {
								aValueArray[i] = aValueArray[i].slice(2);
								myPref = true;
							}
							var myType2 = "";
							if (myType != "notype") {
								for (var j = 0; j < cardbookRepository.cardbookCoreTypes["CARDDAV"][myField].length; j++) {
									if (cardbookRepository.cardbookCoreTypes["CARDDAV"][myField][j][0] == myType) {
										var myCode = cardbookRepository.cardbookCoreTypes["CARDDAV"][myField][j][1].split(";");
										myType2 = myCode[0];
										break;
									}
								}
							}
							if (myPref) {
								if (myType != "notype") {
									aCard[myField].push([ [aValueArray[i]], ["TYPE=PREF", "TYPE=" + myType2], "", [] ]);
								} else {
									aCard[myField].push([ [aValueArray[i]], ["TYPE=PREF"], "", [] ]);
								}
							} else {
								if (myType != "notype") {
									aCard[myField].push([ [aValueArray[i]], ["TYPE=" + myType2], "", [] ]);
								} else {
									aCard[myField].push([ [aValueArray[i]], [], "", [] ]);
								}
							}
						}
					}
				}
			} else {
				var found = false;
				for (var i in cardbookRepository.customFields) {
					for (var j = 0; j < cardbookRepository.customFields[i].length; j++) {
						if (cardbookRepository.customFields[i][j][0] == aField) {
							aCard.others.push(aField + ":" + aValue);
							found = true;
							break;
						}
					}
				}
				if (!found) {
					aCard[aField] = aValue;
				}
			}
		},

		getPrefBooleanFromTypes: function(aArray) {
			for (var i = 0; i < aArray.length; i++) {
				var upperElement = aArray[i].toUpperCase();
				if (upperElement === "PREF" || upperElement === "TYPE=PREF") {
					return true;
				} else if (upperElement.replace(/PREF=[0-9]*/i,"PREF") == "PREF") {
					return true;
				} else if (upperElement.replace(/^TYPE=/ig,"") !== upperElement) {
					var tmpArray = aArray[i].replace(/^TYPE=/ig,"").split(",");
					for (var j = 0; j < tmpArray.length; j++) {
						var upperElement1 = tmpArray[j].toUpperCase();
						if (upperElement1 === "PREF") {
							return true;
						} else if (upperElement1.replace(/PREF=[0-9]*/i,"PREF") == "PREF") {
							return true;
						}
					}
				}
			}
			return false;
		},

		getPrefValueFromTypes: function(aArray, aVersion) {
			if (aVersion == "3.0") {
				return "";
			} else if (cardbookUtils.getPrefBooleanFromTypes(aArray)) {
				for (var i = 0; i < aArray.length; i++) {
					var upperElement = aArray[i].toUpperCase();
					if (upperElement === "PREF" || upperElement === "TYPE=PREF") {
						continue;
					} else if (upperElement.replace(/PREF=[0-9]*/i,"PREF") == "PREF") {
						return upperElement.replace(/PREF=/i,"");
					} else if (upperElement.replace(/^TYPE=/i,"") !== upperElement) {
						var tmpArray = aArray[i].replace(/^TYPE=/ig,"").split(",");
						for (var j = 0; j < tmpArray.length; j++) {
							var upperElement1 = tmpArray[j].toUpperCase();
							if (upperElement1 === "PREF") {
								continue;
							} else if (upperElement1.replace(/PREF=[0-9]*/i,"PREF") == "PREF") {
								return upperElement1.replace(/PREF=/i,"");
							}
						}
					}
				}
			}
			return "";
		},

		getOnlyTypesFromTypes: function(aArray) {
			function deletePrefs(element) {
				return !(element.toUpperCase().replace(/TYPE=PREF/i,"PREF").replace(/PREF=[0-9]*/i,"PREF") == "PREF");
			}
			var result = [];
			for (var i = 0; i < aArray.length; i++) {
				var upperElement = aArray[i].toUpperCase();
				if (upperElement == "PREF" || upperElement == "TYPE=PREF") {
					continue;
				} else if (upperElement == "HOME" || upperElement == "FAX" || upperElement == "CELL" || upperElement == "WORK") {
					result.push(aArray[i]);
				} else if (upperElement.replace(/^TYPE=/i,"") !== upperElement) {
					var tmpArray = aArray[i].replace(/^TYPE=/ig,"").split(",").filter(deletePrefs);
					for (var j = 0; j < tmpArray.length; j++) {
						if (tmpArray[j] == "VOICE" || tmpArray[j] == "INTERNET") {
							continue;
						}
						result.push(tmpArray[j]);
					}
				}
			}
			return result;
		},

		getNotTypesFromTypes: function(aArray) {
			var result = [];
			for (var i = 0; i < aArray.length; i++) {
				var upperElement = aArray[i].toUpperCase();
				if (upperElement === "PREF" || upperElement === "TYPE=PREF") {
					continue;
				} else if (upperElement === "HOME" || upperElement === "FAX" || upperElement === "CELL" || upperElement === "WORK") {
					continue;
				} else if (upperElement.replace(/PREF=[0-9]*/i,"PREF") == "PREF") {
					continue;
				} else if (upperElement.replace(/^TYPE=/i,"") === upperElement) {
					result.push(aArray[i]);
				}
			}
			return result.join(",");
		},

		addEventstoCard: function(aCard, aEventsArray, aPGNextNumber, aDateFormat) {
			var myEventsArray = [];
			for (var i = 0; i < aEventsArray.length; i++) {
				var myValue = cardbookDates.getVCardDateFromDateString(aEventsArray[i][0], aDateFormat);
				if (aEventsArray[i][2]) {
					myEventsArray.push("ITEM" + aPGNextNumber + ".X-ABDATE;TYPE=PREF:" + myValue);
				} else {
					myEventsArray.push("ITEM" + aPGNextNumber + ".X-ABDATE:" + myValue);
				}
				myEventsArray.push("ITEM" + aPGNextNumber + ".X-ABLABEL:" + aEventsArray[i][1]);
				aPGNextNumber++;
			}
			aCard.others = myEventsArray.concat(aCard.others);
		},

		getCardEvents: function(aCardNoteArray, aCardOthers) {
			var myResult = [];
			var myRemainingNote = [];
			var myRemainingOthers = [];
			var eventInNoteEventPrefix = cardbookRepository.strBundle.GetStringFromName("eventInNoteEventPrefix");
			var typesList = [ "Birthday" , eventInNoteEventPrefix ];
			for (var i = 0; i < aCardNoteArray.length; i++) {
				var found = false;
				for (var j in typesList) {
					var myType = typesList[j];
					// compatibility when not localized
					var EmptyParamRegExp1 = new RegExp("^" + myType + ":([^:]*):(.*)", "ig");
					if (aCardNoteArray[i].replace(EmptyParamRegExp1, "$1") != aCardNoteArray[i]) {
						var lNotesName = aCardNoteArray[i].replace(EmptyParamRegExp1, "$1").replace(/^\s+|\s+$/g,"");
						if (aCardNoteArray[i].replace(EmptyParamRegExp1, "$2") != aCardNoteArray[i]) {
							var lNotesDateFound = aCardNoteArray[i].replace(EmptyParamRegExp1, "$2").replace(/^\s+|\s+$/g,"");
							if (lNotesDateFound.endsWith(":PREF")) {
								myResult.push([lNotesDateFound.replace(":PREF", ""), lNotesName, true]);
							} else {
								myResult.push([lNotesDateFound, lNotesName, false]);
							}
							found = true;
							break;
						}
					}
				}
				if (!found) {
					myRemainingNote.push(aCardNoteArray[i]);
				}
			}
			while (myRemainingNote[0] == "") {
				myRemainingNote.shift();
			}
			var myPGToBeParsed = {};
			for (var i = 0; i < aCardOthers.length; i++) {
				var localDelim1 = aCardOthers[i].indexOf(":",0);
				if (localDelim1 >= 0) {
					var vCardDataArrayHeader = aCardOthers[i].substr(0, localDelim1).trim();
					var vCardDataArrayTrailer = aCardOthers[i].substr(localDelim1+1, aCardOthers[i].length).trim();
					var localDelim2 = vCardDataArrayHeader.indexOf(";",0);
					if (localDelim2 >= 0) {
						var vCardDataArrayHeaderKey = vCardDataArrayHeader.substr(0,localDelim2).toUpperCase();
						var vCardDataArrayHeaderOption = vCardDataArrayHeader.substr(localDelim2+1,vCardDataArrayHeader.length);
					} else {
						var vCardDataArrayHeaderKey = vCardDataArrayHeader.toUpperCase();
						var vCardDataArrayHeaderOption = "";
					}
					if (vCardDataArrayHeaderKey.endsWith(".X-ABDATE")) {
						var myPGName = vCardDataArrayHeaderKey.replace(".X-ABDATE", "").toUpperCase();
						if (!(myPGToBeParsed[myPGName] != null && myPGToBeParsed[myPGName] !== undefined && myPGToBeParsed[myPGName] != "")) {
							myPGToBeParsed[myPGName] = ["", "", false];
						}
						myPGToBeParsed[myPGName][0] = vCardDataArrayTrailer;
						if (cardbookUtils.getPrefBooleanFromTypes([vCardDataArrayHeaderOption])) {
							myPGToBeParsed[myPGName][2] = true;
						}
					} else if (vCardDataArrayHeader.endsWith(".X-ABLABEL")) {
						var myPGName = vCardDataArrayHeader.replace(".X-ABLABEL", "").toUpperCase();
						if (!(myPGToBeParsed[myPGName] != null && myPGToBeParsed[myPGName] !== undefined && myPGToBeParsed[myPGName] != "")) {
							myPGToBeParsed[myPGName] = ["", "", false];
						}
						myPGToBeParsed[myPGName][1] = vCardDataArrayTrailer;
					} else {
						myRemainingOthers.push(aCardOthers[i]);
					}
				} else {
					myRemainingOthers.push(aCardOthers[i]);
				}
			}
			for (var i in myPGToBeParsed) {
				if (myPGToBeParsed[i][0] != "" && myPGToBeParsed[i][1] != "") {
					myResult.push([myPGToBeParsed[i][0], myPGToBeParsed[i][1], myPGToBeParsed[i][2]]);
				} else if (myPGToBeParsed[i][0] != "") {
					if (myPGToBeParsed[i][2]) {
						myRemainingOthers.push(i + ".X-ABLABEL;TYPE=PREF:" + myPGToBeParsed[i][1]);
					} else {
						myRemainingOthers.push(i + ".X-ABLABEL:" + myPGToBeParsed[i][1]);
					}
				} else if (myPGToBeParsed[i][1] != "") {
					if (myPGToBeParsed[i][2]) {
						myRemainingOthers.push(i + ".X-ABDATE;TYPE=PREF:" + myPGToBeParsed[i][0]);
					} else {
						myRemainingOthers.push(i + ".X-ABDATE:" + myPGToBeParsed[i][0]);
					}
				}
			}
			return {result: myResult, remainingNote: myRemainingNote, remainingOthers: myRemainingOthers};
		},

		getDataForUpdatingFile: function(aList, aMediaConversion) {
			var dataForExport = "";
			var k = 0;
			for (var i = 0; i < aList.length; i++) {
				if (k === 0) {
					dataForExport = cardbookUtils.cardToVcardData(aList[i], aMediaConversion);
					k = 1;
				} else {
					dataForExport = dataForExport + "\r\n" + cardbookUtils.cardToVcardData(aList[i], aMediaConversion);
				}
			}
			return dataForExport;
		},

		getSelectedCards: function () {
			var myTree = document.getElementById('cardsTree');
			var listOfSelectedCard = [];
			var numRanges = myTree.view.selection.getRangeCount();
			var start = new Object();
			var end = new Object();
			for (var i = 0; i < numRanges; i++) {
				myTree.view.selection.getRangeAt(i,start,end);
				for (var j = start.value; j <= end.value; j++){
					var myId = myTree.view.getCellText(j, {id: "cbid"});
					if (cardbookRepository.cardbookCards[myId]) {
						listOfSelectedCard.push(cardbookRepository.cardbookCards[myId]);
					}
				}
			}
			return listOfSelectedCard;
		},

		getSelectedCardsCount: function () {
			var listOfUid = [];
			listOfUid = cardbookUtils.getSelectedCards();
			return listOfUid.length;
		},

		setSelectedAccount: function (aAccountId, aFirstVisibleRow, aLastVisibleRow) {
			var myTree = document.getElementById('accountsOrCatsTree');
			if (aAccountId == "" || myTree.view.rowCount <= 0) {
				return;
			}
			var foundIndex = 0;
			for (var i = 0; i < myTree.view.rowCount; i++) {
				if (myTree.view.getCellText(i, {id: "accountId"}) == aAccountId) {
					foundIndex = i;
					break;
				}
			}
			myTree.view.selection.select(foundIndex);
			if (foundIndex < aFirstVisibleRow || foundIndex > aLastVisibleRow) {
				myTree.boxObject.scrollToRow(foundIndex);
			} else {
				myTree.boxObject.scrollToRow(aFirstVisibleRow);
			}
		},

		setSelectedCards: function (aListOfCard, aFirstVisibleRow, aLastVisibleRow) {
			var myList = JSON.parse(JSON.stringify(aListOfCard));
			if (myList.length == 0) {
				return;
			}
			var foundIndex = 0;
			var myTree = document.getElementById('cardsTree');
			myTree.view.selection.clearSelection();
			// the list of Cards should be ordered
			var treeLength = myTree.view.rowCount;
			for (var j = 0; j < treeLength; j++) {
				if (myList.length == 0) {
					break;
				}
				if (myTree.view.getCellText(j, {id: "cbid"}) == myList[0].cbid) {
					myTree.view.selection.rangedSelect(j,j,true);
					myList.shift();
					if (foundIndex == 0) {
						foundIndex = j;
					}
				}
				if (j == treeLength -1) {
					break;
				}
			}
			if (foundIndex < aFirstVisibleRow || foundIndex > aLastVisibleRow) {
				myTree.boxObject.scrollToRow(foundIndex);
			} else {
				myTree.boxObject.scrollToRow(aFirstVisibleRow);
			}
		},

		getSelectedCardsDirPrefId: function () {
			var myTree = document.getElementById('cardsTree');
			var listOfUid = [];
			var numRanges = myTree.view.selection.getRangeCount();
			var start = new Object();
			var end = new Object();
			for (var i = 0; i < numRanges; i++) {
				myTree.view.selection.getRangeAt(i,start,end);
				for (var j = start.value; j <= end.value; j++){
					listOfUid.push(myTree.view.getCellText(j, {id: "dirPrefId"}));
				}
			}
			return cardbookRepository.arrayUnique(listOfUid);
		},

		getSelectedCardsId: function () {
			var myTree = document.getElementById('cardsTree');
			var listOfUid = [];
			var numRanges = myTree.view.selection.getRangeCount();
			var start = new Object();
			var end = new Object();
			for (var i = 0; i < numRanges; i++) {
				myTree.view.selection.getRangeAt(i,start,end);
				for (var j = start.value; j <= end.value; j++){
					listOfUid.push(myTree.view.getCellText(j, {id: "cbid"}));
				}
			}
			return listOfUid;
		},

		getAccountId: function(aPrefId) {
			var mySepPosition = aPrefId.indexOf("::",0);
			if (mySepPosition != -1) {
				return aPrefId.substr(0,mySepPosition);
			} else {
				return aPrefId;
			}
		},

		getPositionOfAccountId: function(aAccountId) {
			for (var i = 0; i < cardbookDirTree.visibleData.length; i++) {
				if (cardbookDirTree.visibleData[i][4] == aAccountId) {
					return i;
				}
			}
			
			return -1;
		},

		getPositionOfCardId: function(aAccountId, aCardId) {
			for (var i = 0; i < cardbookRepository.cardbookDisplayCards[aAccountId].cards.length; i++) {
				if (cardbookRepository.cardbookDisplayCards[aAccountId].cards[i].uid == aCardId) {
					return i;
				}
			}
			return -1;
		},

		displayColumnsPicker: function () {
			if (document && document.popupNode) {
				var target = document.popupNode;
				// for persistence, save the custom columns state
				if (target.localName == "treecol") {
					let treecols = target.parentNode;
					let nodeList = document.getAnonymousNodes(treecols);
					let treeColPicker;
					for (let i = 0; i < nodeList.length; i++) {
						if (nodeList.item(i).localName == "treecolpicker") {
							treeColPicker = nodeList.item(i);
							break;
						}
					}
					let popup = document.getAnonymousElementByAttribute(treeColPicker, "anonid", "popup");
					treeColPicker.buildPopup(popup);
					popup.openPopup(target, "after_start", 0, 0, true);
					return false;
				}
			}
			return true;
		},

		getAvailableAccountNumber: function() {
			var result = 0;
			for (var i = 0; i < cardbookRepository.cardbookAccounts.length; i++) {
				if (cardbookRepository.cardbookAccounts[i][1] && cardbookRepository.cardbookAccounts[i][5] && cardbookRepository.cardbookAccounts[i][6] != "SEARCH") {
					result++;
				}
			}
			return result;
		},

		getFirstAvailableAccount: function() {
			for (var i = 0; i < cardbookRepository.cardbookAccounts.length; i++) {
				if (cardbookRepository.cardbookAccounts[i][1] && cardbookRepository.cardbookAccounts[i][5] && cardbookRepository.cardbookAccounts[i][6] != "SEARCH") {
					return cardbookRepository.cardbookAccounts[i][4];
				}
			}
			return "-1";
		},

		isFileAlreadyOpen: function(aAccountPath) {
			for (var i = 0; i < cardbookRepository.cardbookAccounts.length; i++) {
				if (cardbookRepository.cardbookAccounts[i][1] && cardbookRepository.cardbookAccounts[i][5] && cardbookRepository.cardbookAccounts[i][6] == "FILE") {
					if (cardbookPreferences.getUrl(cardbookRepository.cardbookAccounts[i][4]) == aAccountPath) {
						return true;
					}
				}
			}
			return false;
		},

		isDirectoryAlreadyOpen: function(aAccountPath) {
			for (var i = 0; i < cardbookRepository.cardbookAccounts.length; i++) {
				if (cardbookRepository.cardbookAccounts[i][1] && cardbookRepository.cardbookAccounts[i][5] && cardbookRepository.cardbookAccounts[i][6] == "DIRECTORY") {
					if (cardbookPreferences.getUrl(cardbookRepository.cardbookAccounts[i][4]) == aAccountPath) {
						return true;
					}
				}
			}
			return false;
		},

		isToggleOpen: function(aPrefId) {
			for (var i = 0; i < cardbookRepository.cardbookAccounts.length; i++) {
				if (cardbookRepository.cardbookAccounts[i][4] == aPrefId) {
					if (cardbookRepository.cardbookAccounts[i][2]) {
						return true;
					} else {
						return false;
					}
				}
			}
			return false;
		},

		searchTagCreated: function(aCard) {
			for (var i = 0; i < aCard.others.length; i++) {
				if (aCard.others[i].indexOf("X-THUNDERBIRD-MODIFICATION:CREATED") >= 0) {
					return true;
				}
			}
			return false;
		},

		addTagCreated: function(aCard) {
			cardbookUtils.nullifyTagModification(aCard);
			aCard.others.push("X-THUNDERBIRD-MODIFICATION:CREATED");
			aCard.created = true;
		},

		addTagUpdated: function(aCard) {
			cardbookUtils.nullifyTagModification(aCard);
			aCard.others.push("X-THUNDERBIRD-MODIFICATION:UPDATED");
			aCard.updated = true;
		},

		addTagDeleted: function(aCard) {
			cardbookUtils.nullifyTagModification(aCard);
			aCard.others.push("X-THUNDERBIRD-MODIFICATION:DELETED");
			aCard.deleted = true;
		},

		nullifyTagModification: function(aCard) {
			function removeTagModification(element) {
				return (element.indexOf("X-THUNDERBIRD-MODIFICATION:") == -1);
			}
			aCard.others = aCard.others.filter(removeTagModification);
			aCard.created = false;
			aCard.updated = false;
			aCard.deleted = false;
		},

		updateRev: function(aCard) {
			var sysdate = new Date();
			var year = sysdate.getFullYear();
			var month = ("0" + (sysdate.getMonth() + 1)).slice(-2);
			var day = ("0" + sysdate.getDate()).slice(-2);
			var hour = ("0" + sysdate.getHours()).slice(-2);
			var min = ("0" + sysdate.getMinutes()).slice(-2);
			var sec = ("0" + sysdate.getSeconds()).slice(-2);
			if (aCard.version == "4.0") {
				aCard.rev = year + month + day + "T" + hour + min + sec + "Z";
			} else {
				aCard.rev = year + "-" + month + "-" + day + "T" + hour + ":" + min + ":" + sec + "Z";
			}
		},

		addEtag: function(aCard, aEtag) {
			if (aEtag != null && aEtag !== undefined && aEtag != "") {
				var myPrefType = cardbookPreferences.getType(aCard.dirPrefId);
				if (myPrefType != "FILE" || myPrefType != "DIRECTORY" || myPrefType != "LOCALDB") {
					cardbookUtils.nullifyEtag(aCard);
					aCard.others.push("X-THUNDERBIRD-ETAG:" + aEtag);
					aCard.etag = aEtag;
				}
			}
		},

		nullifyEtag: function(aCard) {
			function removeEtag(element) {
				return (element.indexOf("X-THUNDERBIRD-ETAG:") == -1);
			}
			aCard.others = aCard.others.filter(removeEtag);
			aCard.etag = "";
		},

		prepareCardForCreation: function(aCard, aPrefType, aUrl) {
			if (aUrl[aUrl.length - 1] != '/') {
				aUrl += '/';
			}
			if (aPrefType === "GOOGLE") {
				aCard.cardurl = aUrl + aCard.uid;
			} else {
				aCard.cardurl = aUrl + aCard.uid + ".vcf";
			}
		},

		getCardsFromAccountsOrCats: function () {
			try {
				var listOfSelectedCard = [];
				var myTree = document.getElementById('accountsOrCatsTree');
				if (cardbookRepository.cardbookSearchMode === "SEARCH") {
					var myAccountPrefId = cardbookRepository.cardbookSearchValue;
				} else {
					var myAccountPrefId = myTree.view.getCellText(myTree.currentIndex, {id: "accountId"});
				}
				for (var i = 0; i < cardbookRepository.cardbookDisplayCards[myAccountPrefId].cards.length; i++) {
					listOfSelectedCard.push(cardbookRepository.cardbookDisplayCards[myAccountPrefId].cards[i]);
				}
				return listOfSelectedCard;
			}
			catch (e) {
				wdw_cardbooklog.updateStatusProgressInformation("cardbookUtils.getCardsFromAccountsOrCats error : " + e, "Error");
			}
		},

		getCardsFromCards: function () {
			try {
				var listOfSelectedCard = [];
				var myTree = document.getElementById('cardsTree');
				var numRanges = myTree.view.selection.getRangeCount();
				var start = new Object();
				var end = new Object();
				for (var i = 0; i < numRanges; i++) {
					myTree.view.selection.getRangeAt(i,start,end);
					for (var j = start.value; j <= end.value; j++){
						listOfSelectedCard.push(cardbookRepository.cardbookCards[myTree.view.getCellText(j, {id: "cbid"})]);
					}
				}
				return listOfSelectedCard;
			}
			catch (e) {
				wdw_cardbooklog.updateStatusProgressInformation("cardbookUtils.getCardsFromCards error : " + e, "Error");
			}
		},

		getMediaCacheFile: function (aUid, aDirPrefId, aEtag, aType, aExtension) {
			try {
				aEtag = cardbookUtils.cleanEtag(aEtag);
				var mediaFile = cardbookRepository.getLocalDirectory();
				mediaFile.append(aDirPrefId);
				mediaFile.append("mediacache");
				if (!mediaFile.exists() || !mediaFile.isDirectory()) {
					// read and write permissions to owner and group, read-only for others.
					mediaFile.create(Components.interfaces.nsIFile.DIRECTORY_TYPE, 0o774);
				}
				var fileName = aUid.replace(/^urn:uuid:/i, "") + "." + aEtag + "." + aType + "." + aExtension.toLowerCase();
				fileName = fileName.replace(/([\\\/\:\*\?\"\<\>\|]+)/g, '-');
				mediaFile.append(fileName);
				// bug on windows (with Apple photo)
				if ((Services.appinfo.OS == "WINNT") && (mediaFile.path.length > 259)) {
					mediaFile.initWithPath(mediaFile.path.substring(0, 259));
				}
				return mediaFile;
			}
			catch (e) {
				wdw_cardbooklog.updateStatusProgressInformation("cardbookUtils.getMediaCacheFile error : " + e, "Error");
			}
		},

		changeMediaFromFileToContent: function (aCard) {
			try {
				var mediaName = [ 'photo', 'logo', 'sound' ];

				for (var i in mediaName) {
					if (aCard[mediaName[i]].localURI != null && aCard[mediaName[i]].localURI !== undefined && aCard[mediaName[i]].localURI != "") {
						var myFileURISpec = aCard[mediaName[i]].localURI.replace("VALUE=uri:","");
						if (myFileURISpec.indexOf("file:///") === 0) {
							var myFileURI = Services.io.newURI(myFileURISpec, null, null);
							aCard[mediaName[i]].value = cardbookSynchronization.getFileBinary(myFileURI);
							aCard[mediaName[i]].localURI = "";
						}
					}
				}
			}
			catch (e) {
				wdw_cardbooklog.updateStatusProgressInformation("cardbookUtils.changeMediaFromFileToContent error : " + e, "Error");
			}
		},

		callFilePicker: function (aTitle, aMode, aType, aDefaultFileName, aCallback, aCallbackParam) {
			try {
				var myWindowTitle = cardbookRepository.strBundle.GetStringFromName(aTitle);
				var nsIFilePicker = Components.interfaces.nsIFilePicker;
				var fp = Components.classes["@mozilla.org/filepicker;1"].createInstance(nsIFilePicker);
				if (aMode === "SAVE") {
					fp.init(window, myWindowTitle, nsIFilePicker.modeSave);
				} else if (aMode === "OPEN") {
					fp.init(window, myWindowTitle, nsIFilePicker.modeOpen);
				}
				if (aType === "VCF") {
					fp.appendFilter("VCF File","*.vcf");
				} else if (aType === "TPL") {
					fp.appendFilter("TPL File","*.tpl");
				} else if (aType === "EXPORTFILE") {
					//bug 545091 on linux and macosx
					fp.defaultExtension = "vcf";
					fp.appendFilter("VCF File","*.vcf");
					fp.appendFilter("CSV File","*.csv");
				} else if (aType === "IMAGES") {
					fp.appendFilters(nsIFilePicker.filterImages);
				}
				fp.appendFilters(fp.filterAll);
				if (aDefaultFileName != null && aDefaultFileName !== undefined && aDefaultFileName != "") {
					fp.defaultString = aDefaultFileName;
				}
				fp.open(rv => {
					if (rv == nsIFilePicker.returnOK || rv == nsIFilePicker.returnReplace) {
						aCallback(fp.file, aCallbackParam);
					}
				});
			}
			catch (e) {
				wdw_cardbooklog.updateStatusProgressInformation("cardbookUtils.callFilePicker error : " + e, "Error");
			}
		},

		callDirPicker: function (aTitle, aCallback, aCallbackParam) {
			try {
				var myWindowTitle = cardbookRepository.strBundle.GetStringFromName(aTitle);
				var nsIFilePicker = Components.interfaces.nsIFilePicker;
				var fp = Components.classes["@mozilla.org/filepicker;1"].createInstance(nsIFilePicker);
				fp.init(window, myWindowTitle, nsIFilePicker.modeGetFolder);
				fp.open(rv => {
					if (rv == nsIFilePicker.returnOK || rv == nsIFilePicker.returnReplace) {
						aCallback(fp.file, aCallbackParam);
					}
				});
			}
			catch (e) {
				wdw_cardbooklog.updateStatusProgressInformation("cardbookUtils.callDirPicker error : " + e, "Error");
			}
		},

		getTempFile: function (aFileName) {
			var myFile = Services.dirsvc.get("TmpD", Components.interfaces.nsIFile);
			if (aFileName) {
				myFile.append(aFileName);
			}
			return myFile;
		},

		getFileExtension: function (aFile) {
			var myFileArray = aFile.split("/");
			var myFileArray1 = myFileArray[myFileArray.length-1].split("\\");
			return cardbookUtils.getFileNameExtension(myFileArray1[myFileArray1.length-1]);
		},

		getFileNameExtension: function (aFileName) {
			var myFileArray = aFileName.split(".");
			if (myFileArray.length == 1) {
				var myExtension = "";
			} else {
				var myExtension = myFileArray[myFileArray.length-1];
			}
			return myExtension;
		},

		cleanEtag: function (aEtag) {
			if (aEtag) {
				if (aEtag.startsWith("https://") || aEtag.startsWith("http://") ) {
					// for open-exchange
					var myEtagArray = aEtag.split("/");
					aEtag = myEtagArray[myEtagArray.length - 1];
					aEtag = aEtag.replace(/(.*)_([^_]*)/, "$2");
				}
				return aEtag;
			}
			return "";
		},

		getPrefNameFromPrefId: function(aPrefId) {
			return cardbookPreferences.getName(aPrefId);
		},

		getFreeFileName: function(aDirName, aName, aId, aExtension) {
			var myFile = Components.classes["@mozilla.org/file/local;1"].createInstance(Components.interfaces.nsIFile);
			myFile.initWithPath(aDirName);
			myFile.append(aName.replace(/([\\\/\:\*\?\"\<\>\|]+)/g, '-') + aExtension);
			if (myFile.exists()) {
				var i = 0;
				while (i < 100) {
					var myFile = Components.classes["@mozilla.org/file/local;1"].createInstance(Components.interfaces.nsIFile);
					myFile.initWithPath(aDirName);
					myFile.append(aName.replace(/([\\\/\:\*\?\"\<\>\|]+)/g, '-') + "." + i + aExtension);
					if (!(myFile.exists())) {
						return myFile.leafName;
					}
					i++;
				}
				return aId + aExtension;
			} else {
				return myFile.leafName;
			}
		},

		getFileNameForCard: function(aDirName, aName, aId) {
			return cardbookUtils.getFreeFileName(aDirName, aName, aId.replace(/^urn:uuid:/i, ""), ".vcf");
		},

		getFileNameFromUrl: function(aUrl) {
			var keyArray = aUrl.split("/");
			var key = decodeURIComponent(keyArray[keyArray.length - 1]);
			return key.replace(/^urn:uuid:/i, "").replace(/([\\\/\:\*\?\"\<\>\|]+)/g, '-');
		},

		getFileCacheNameFromCard: function(aCard, aPrefIdType) {
			if (aCard.cacheuri != "") {
				return aCard.cacheuri;
			} else if (aPrefIdType === "DIRECTORY") {
				var myDirPrefIdUrl = cardbookPreferences.getUrl(aCard.dirPrefId);
				aCard.cacheuri = cardbookUtils.getFileNameForCard(myDirPrefIdUrl, aCard.fn, aCard.uid);
			} else {
				if (aCard.cardurl != null && aCard.cardurl !== undefined && aCard.cardurl != "") {
					aCard.cacheuri = cardbookUtils.getFileNameFromUrl(aCard.cardurl);
				} else {
					if (aPrefIdType === "GOOGLE") {
						aCard.cacheuri = cardbookUtils.getFileNameFromUrl(aCard.uid);
					} else {
						aCard.cacheuri = cardbookUtils.getFileNameFromUrl(aCard.uid) + ".vcf";
					}
				}
			}
			return aCard.cacheuri;
		},

		randomChannel: function(brightness) {
			var r = 255-brightness;
			var n = 0|((Math.random() * r) + brightness);
			var s = n.toString(16);
			return (s.length==1) ? '0'+s : s;
		},

		randomColor: function(brightness) {
			return '#' + cardbookUtils.randomChannel(brightness) + cardbookUtils.randomChannel(brightness) + cardbookUtils.randomChannel(brightness);
		},

		getPrefAddressFromCard: function (aCard, aType, aAddressPref) {
			var listOfAddress = [];
			if (aCard != null && aCard !== undefined && aCard != "") {
				var notfoundOnePrefAddress = true;
				var listOfPrefAddress = [];
				var myPrefValue;
				var myOldPrefValue = 0;
				for (var j = 0; j < aCard[aType].length; j++) {
					var addressText = aCard[aType][j][0][0];
					if (aAddressPref) {
						for (var k = 0; k < aCard[aType][j][1].length; k++) {
							if (aCard[aType][j][1][k].toUpperCase().indexOf("PREF") >= 0) {
								if (aCard[aType][j][1][k].toUpperCase().indexOf("PREF=") >= 0) {
									myPrefValue = aCard[aType][j][1][k].toUpperCase().replace("PREF=","");
								} else {
									myPrefValue = 1;
								}
								if (myPrefValue == myOldPrefValue || myOldPrefValue === 0) {
									listOfPrefAddress.push(addressText);
									myOldPrefValue = myPrefValue;
								} else if (myPrefValue < myOldPrefValue) {
									listOfPrefAddress = [];
									listOfPrefAddress.push(addressText);
									myOldPrefValue = myPrefValue;
								}
								notfoundOnePrefAddress = false;
							}
						}
					} else {
						listOfAddress.push(addressText);
						notfoundOnePrefAddress = false;
					}
				}
				if (notfoundOnePrefAddress) {
					for (var j = 0; j < aCard[aType].length; j++) {
						listOfAddress.push(aCard[aType][j][0][0]);
					}
				} else {
					for (var j = 0; j < listOfPrefAddress.length; j++) {
						listOfAddress.push(listOfPrefAddress[j]);
					}
				}
			}
			return listOfAddress;
		},

		getEmailsFromCard: function (aCard, aEmailPref) {
			var listOfEmail = [];
			if (aCard != null && aCard !== undefined && aCard != "") {
				var notfoundOnePrefEmail = true;
				var listOfPrefEmail = [];
				var myPrefValue;
				var myOldPrefValue = 0;
				for (var j = 0; j < aCard.email.length; j++) {
					var emailText = aCard.email[j][0][0];
					if (aEmailPref) {
						for (var k = 0; k < aCard.email[j][1].length; k++) {
							if (aCard.email[j][1][k].toUpperCase().indexOf("PREF") >= 0) {
								if (aCard.email[j][1][k].toUpperCase().indexOf("PREF=") >= 0) {
									myPrefValue = aCard.email[j][1][k].toUpperCase().replace("PREF=","");
								} else {
									myPrefValue = 1;
								}
								if (myPrefValue == myOldPrefValue || myOldPrefValue === 0) {
									listOfPrefEmail.push(emailText);
									myOldPrefValue = myPrefValue;
								} else if (myPrefValue < myOldPrefValue) {
									listOfPrefEmail = [];
									listOfPrefEmail.push(emailText);
									myOldPrefValue = myPrefValue;
								}
								notfoundOnePrefEmail = false;
							}
						}
					} else {
						listOfEmail.push(emailText);
						notfoundOnePrefEmail = false;
					}
				}
				if (notfoundOnePrefEmail) {
					for (var j = 0; j < aCard.email.length; j++) {
						var email = aCard.email[j][0][0];
						listOfEmail.push(email);
					}
				} else {
					for (var j = 0; j < listOfPrefEmail.length; j++) {
						listOfEmail.push(listOfPrefEmail[j]);
					}
				}
			}
			return listOfEmail;
		},

		getEmailsFromList: function (aList) {
			var emailResult = [];
			var recursiveList = [];
			
			function _verifyRecursivity(aList1) {
				for (var i = 0; i < recursiveList.length; i++) {
					if (recursiveList[i] == aList1) {
						cardbookUtils.formatStringForOutput("errorInfiniteLoopRecursion", [recursiveList.toSource()], "Error");
						return false;
					}
				}
				recursiveList.push(aList1);
				return true;
			};
					
			function _getEmails(aCard, aPrefEmails) {
				if (aCard.isAList) {
					var myList = aCard.fn;
					if (_verifyRecursivity(aCard)) {
						_convert(aCard);
					}
				} else {
					emailResult.push([aCard.fn, aCard.emails]);
				}
			};
					
			function _convert(aList) {
				recursiveList.push(aList.fn);
				if (aList.version == "4.0") {
					for (var k = 0; k < aList.member.length; k++) {
						if (aList.member[k].startsWith("mailto:")) {
							var email = aList.member[k].replace("mailto:", "");
							emailResult.push(["", [email.toLowerCase()]]);
						} else {
							var uid = aList.member[k].replace("urn:uuid:", "");
							if (cardbookRepository.cardbookCards[aList.dirPrefId+"::"+uid]) {
								var myTargetCard = cardbookRepository.cardbookCards[aList.dirPrefId+"::"+uid];
								_getEmails(myTargetCard);
							}
						}
					}
				} else if (aList.version == "3.0") {
					var memberCustom = cardbookPreferences.getStringPref("extensions.cardbook.memberCustom");
					for (var k = 0; k < aList.others.length; k++) {
						var localDelim1 = aList.others[k].indexOf(":",0);
						if (localDelim1 >= 0) {
							var header = aList.others[k].substr(0,localDelim1);
							var trailer = aList.others[k].substr(localDelim1+1,aList.others[k].length);
							if (header == memberCustom) {
								if (trailer.startsWith("mailto:")) {
									var email = trailer.replace("mailto:", "");
									emailResult.push(["", [email.toLowerCase()]]);
								} else {
									var uid = trailer.replace("urn:uuid:", "");
									if (cardbookRepository.cardbookCards[aList.dirPrefId+"::"+uid]) {
										var myTargetCard = cardbookRepository.cardbookCards[aList.dirPrefId+"::"+uid];
										_getEmails(myTargetCard);
									}
								}
							}
						}
					}
				}
			};
			
			_convert(aList);
			return emailResult;
		},

		getMimeEmailsFromCards: function (aListOfCards, aOnlyEmail) {
			if (aOnlyEmail) {
				var useOnlyEmail = aOnlyEmail;
			} else {
				var useOnlyEmail = cardbookPreferences.getBoolPref("extensions.cardbook.useOnlyEmail");
			}
			var result = [];
			for (var i = 0; i < aListOfCards.length; i++) {
				for (var j = 0; j < aListOfCards[i].emails.length; j++) {
					if (useOnlyEmail) {
						result.push(aListOfCards[i].emails[j]);
					} else {
						result.push(MailServices.headerParser.makeMimeAddress(aListOfCards[i].fn, aListOfCards[i].emails[j]));
					}
				}
			}
			return result;
		},

		getMimeEmailsFromCardsAndLists: function (aListOfCards, aOnlyEmail) {
			if (aOnlyEmail) {
				var useOnlyEmail = aOnlyEmail;
			} else {
				var useOnlyEmail = cardbookPreferences.getBoolPref("extensions.cardbook.useOnlyEmail");
			}
			var result = {};
			result.emptyResults = [];
			result.notEmptyResults = [];
			for (var i = 0; i < aListOfCards.length; i++) {
				if (aListOfCards[i].isAList) {
					var listOfEmail = [];
					listOfEmail = cardbookUtils.getEmailsFromList(aListOfCards[i]);
					for (var j = 0; j < listOfEmail.length; j++) {
						if (listOfEmail[j][1].length == 0) {
							result.emptyResults.push(listOfEmail[j][0]);
						} else {
							for (var k = 0; k < listOfEmail[j][1].length; k++) {
								if (useOnlyEmail) {
									result.notEmptyResults.push(listOfEmail[j][1][k]);
								} else {
									result.notEmptyResults.push(MailServices.headerParser.makeMimeAddress(listOfEmail[j][0], listOfEmail[j][1][k]));
								}
							}
						}
					}
				} else {
					if (aListOfCards[i].emails.length == 0) {
						result.emptyResults.push(aListOfCards[i].fn);
					} else {
						for (var j = 0; j < aListOfCards[i].emails.length; j++) {
							if (useOnlyEmail) {
								result.notEmptyResults.push(aListOfCards[i].emails[j]);
							} else {
								result.notEmptyResults.push(MailServices.headerParser.makeMimeAddress(aListOfCards[i].fn, aListOfCards[i].emails[j]));
							}
						}
					}
				}
			}
			return result;
		},

		getAddressesFromCards: function (aListOfCards) {
			var listOfAddresses= [];
			if (aListOfCards != null && aListOfCards !== undefined && aListOfCards != "") {
				for (var i = 0; i < aListOfCards.length; i++) {
					for (var j = 0; j < aListOfCards[i].adr.length; j++) {
						var adress = aListOfCards[i].adr[j][0];
						listOfAddresses.push(adress);
					}
				}
			}
			return listOfAddresses;
		},

		getURLsFromCards: function (aListOfCards) {
			var listOfURLs= [];
			if (aListOfCards != null && aListOfCards !== undefined && aListOfCards != "") {
				for (var i = 0; i < aListOfCards.length; i++) {
					for (var j = 0; j < aListOfCards[i].url.length; j++) {
						var url = aListOfCards[i].url[j][0];
						listOfURLs.push(url);
					}
				}
			}
			return listOfURLs;
		},

		openURL: function (aUrl) {
			try {
				var uri = Services.io.newURI(aUrl, null, null);
			}
			catch(e) {
				cardbookUtils.formatStringForOutput("invalidURL", [aUrl], "Error");
				return;
			}
			var localizeTarget = cardbookPreferences.getStringPref("extensions.cardbook.localizeTarget");
			if (localizeTarget === "in") {
				let tabmail = document.getElementById("tabmail");
				if (!tabmail) {
					// Try opening new tabs in an existing 3pane window
					let mail3PaneWindow = Services.wm.getMostRecentWindow("mail:3pane");
					if (mail3PaneWindow) {
						tabmail = mail3PaneWindow.document.getElementById("tabmail");
						mail3PaneWindow.focus();
					}
				}
				if (tabmail) {
					tabmail.openTab("contentTab", {contentPage: aUrl});
				} else {
					window.openDialog("chrome://messenger/content/", "_blank","chrome,dialog=no,all", null,
					{ tabType: "contentTab", tabParams: {contentPage: aUrl} });
				}
			} else if (localizeTarget === "out") {
				cardbookUtils.openExternalURL(aUrl);
			}
		},

		openIMPP: function (aIMPPRow) {
			var serviceCode = cardbookTypes.getIMPPCode(aIMPPRow[1]);
			var serviceProtocol = cardbookTypes.getIMPPProtocol(aIMPPRow[0]);
			if (serviceCode != "") {
				var serviceLine = [];
				serviceLine = cardbookTypes.getIMPPLineForCode(serviceCode)
				if (serviceLine[0]) {
					var myValue = aIMPPRow[0].join(" ");
					var myRegexp = new RegExp("^" + serviceLine[2] + ":");
					var myAddress = aIMPPRow[0][0].replace(myRegexp, "");
					cardbookUtils.openExternalURL(cardbookUtils.formatIMPPForOpenning(serviceLine[2] + ":" + myAddress));
				}
			} else if (serviceProtocol != "") {
				var serviceLine = [];
				serviceLine = cardbookTypes.getIMPPLineForProtocol(serviceProtocol)
				if (serviceLine[0]) {
					var myRegexp = new RegExp("^" + serviceLine[2] + ":");
					var myAddress = aIMPPRow[0][0].replace(myRegexp, "");
					cardbookUtils.openExternalURL(cardbookUtils.formatIMPPForOpenning(serviceLine[2] + ":" + myAddress));
				}
			}
		},

		openTel: function (aValue) {
			var telProtocolLine = cardbookPreferences.getStringPref("extensions.cardbook.tels.0");
			var telProtocolLineArray = telProtocolLine.split(':');
			if (telProtocolLineArray[2]) {
				var telProtocol = telProtocolLineArray[2];
			} else {
				var telProtocol = "callto";
			}
			var myValue = cardbookUtils.formatTelForOpenning(aValue);
			if (telProtocol != "url") {
				var myResult = telProtocol + ":" + myValue;
				cardbookUtils.openExternalURL(myResult);
			} else {
				var myUrl = cardbookPreferences.getStringPref("extensions.cardbook.URLPhoneURL").replace("$1", myValue);
				var myBackground = cardbookPreferences.getBoolPref("extensions.cardbook.URLPhoneBackground");
				if (myBackground) {
					var myUser = cardbookPreferences.getStringPref("extensions.cardbook.URLPhoneUser");
					var myPassword = cardbookPasswordManager.getPassword(myUser, myUrl);
					var req = new XMLHttpRequest();
					req.open('GET', myUrl, true, myUser, myPassword);
					req.send(null);
				} else {
					cardbookUtils.openExternalURL(myUrl);
				}
			}
		},

		openExternalURL: function (aUrl) {
			var uri = Services.io.newURI(aUrl, null, null);
			var externalProtocolService = Components.classes["@mozilla.org/uriloader/external-protocol-service;1"].getService(Components.interfaces.nsIExternalProtocolService);
			externalProtocolService.loadURI(uri, null);
		},

		isMyCardAList: function (aCard) {
			if (aCard.version == "4.0") {
				return (aCard.kind.toLowerCase() == 'group');
			} else if (aCard.version == "3.0") {
				var kindCustom = cardbookPreferences.getStringPref("extensions.cardbook.kindCustom");
				for (var i = 0; i < aCard.others.length; i++) {
					var localDelim1 = aCard.others[i].indexOf(":",0);
					if (localDelim1 >= 0) {
						var header = aCard.others[i].substr(0,localDelim1);
						if (header == kindCustom) {
							var trailer = aCard.others[i].substr(localDelim1+1,aCard.others[i].length);
							return (trailer.toLowerCase() == 'group');
						}
					}
				}
			}
			return false;
		},
		
		// aMode : export|import|search|cardstree
		getAllAvailableColumns: function (aMode) {
			var result = [];
			for (var i in cardbookRepository.allColumns) {
				for (var j = 0; j < cardbookRepository.allColumns[i].length; j++) {
					if (i != "arrayColumns" && i != "categories" && i != "calculated" && i != "technicalForTree") {
						result.push([cardbookRepository.allColumns[i][j], cardbookRepository.strBundle.GetStringFromName(cardbookRepository.allColumns[i][j] + "Label")]);
					} else if (i == "calculated" && aMode == "search") {
						result.push([cardbookRepository.allColumns[i][j], cardbookRepository.strBundle.GetStringFromName(cardbookRepository.allColumns[i][j] + "Label")]);
					} else if (i == "calculated" && aMode == "cardstree") {
						result.push([cardbookRepository.allColumns[i][j], cardbookRepository.strBundle.GetStringFromName(cardbookRepository.allColumns[i][j] + "Label")]);
					} else if (i == "technicalForTree" && aMode == "cardstree") {
						result.push([cardbookRepository.allColumns[i][j], cardbookRepository.strBundle.GetStringFromName(cardbookRepository.allColumns[i][j] + "Label")]);
					} else if (i == "categories") {
						result.push([cardbookRepository.allColumns[i][j] + ".0.array", cardbookRepository.strBundle.GetStringFromName(cardbookRepository.allColumns[i][j] + "Label")]);
					}
				}
			}
			for (var i in cardbookRepository.customFields) {
				for (var j = 0; j < cardbookRepository.customFields[i].length; j++) {
					result.push([cardbookRepository.customFields[i][j][0], cardbookRepository.customFields[i][j][1]]);
				}
			}
			for (var i = 0; i < cardbookRepository.allColumns.arrayColumns.length; i++) {
				for (var k = 0; k < cardbookRepository.allColumns.arrayColumns[i][1].length; k++) {
					result.push([cardbookRepository.allColumns.arrayColumns[i][0] + "." + k + ".all",
												cardbookRepository.strBundle.GetStringFromName(cardbookRepository.allColumns.arrayColumns[i][1][k] + "Label")]);
				}
				for (var k = 0; k < cardbookRepository.allColumns.arrayColumns[i][1].length; k++) {
					result.push([cardbookRepository.allColumns.arrayColumns[i][0] + "." + k + ".notype",
												cardbookRepository.strBundle.GetStringFromName(cardbookRepository.allColumns.arrayColumns[i][1][k] + "Label") + " (" + cardbookRepository.strBundle.GetStringFromName("importNoTypeLabel") + ")"]);
				}
				var myPrefTypes = cardbookTypes.getTypesFromDirPrefId(cardbookRepository.allColumns.arrayColumns[i][0]);
				for (var j = 0; j < myPrefTypes.length; j++) {
					for (var k = 0; k < cardbookRepository.allColumns.arrayColumns[i][1].length; k++) {
						result.push([cardbookRepository.allColumns.arrayColumns[i][0] + "." + k + "." + myPrefTypes[j][1],
													cardbookRepository.strBundle.GetStringFromName(cardbookRepository.allColumns.arrayColumns[i][1][k] + "Label") + " (" + myPrefTypes[j][0] + ")"]);
					}
				}
			}
			return result;
		},

		CSVToArray: function (aContent, aDelimiter) {
			var result = [];
			var re = /[\n\u0085\u2028\u2029]|\r\n?/;
			var aContentArray = aContent.split(re);
			while (aContentArray[aContentArray.length - 1] == "") {
				aContentArray.pop();
			}
			if (aDelimiter != null && aDelimiter !== undefined && aDelimiter != "") {
				var myDelimiter = aDelimiter;
			} else {
				var myDelimiter = ";";
			}
			// first part for the splitted lines
			var myNewContent = [];
			for (var i = 0; i < aContentArray.length; i++) {
				var myCurrentContent = aContentArray[i].replace(/\\\"/g,"@ESCAPEDDOUBLEQUOTES@").replace(/\\\,/g,"@ESCAPEDCOMMA@").replace(/\\\;/g,"@ESCAPEDSEMICOLON@");
				while (true) {
					var countDoublequotes = (myCurrentContent.match(/\"/g) || []).length;
					if ((countDoublequotes % 2) === 0) {
						myNewContent.push(myCurrentContent);
						break;
					} else {
						i++;
						myCurrentContent = myCurrentContent + "\r\n" + aContentArray[i].replace(/\\\"/g,"@ESCAPEDDOUBLEQUOTES@").replace(/\\\,/g,"@ESCAPEDCOMMA@").replace(/\\\;/g,"@ESCAPEDSEMICOLON@");
					}
				}
			}
			// second part for the splitted fields
			for (var i = 0; i < myNewContent.length; i++) {
				var tmpResult = [];
				var tmpArray = myNewContent[i].split(myDelimiter);
				for (var j = 0; j < tmpArray.length; j++) {
					var myCurrentContent = tmpArray[j];
					while (true) {
						if ((myCurrentContent[0] == '"')) {
							var countDoublequotes = (myCurrentContent.match(/\"/g) || []).length;
							if ((countDoublequotes % 2) === 0) {
								tmpResult = tmpResult.concat(myCurrentContent.replace(/@ESCAPEDDOUBLEQUOTES@/g , '\"').replace(/@ESCAPEDCOMMA@/g , "\,").replace(/@ESCAPEDSEMICOLON@/g , "\;"));
								break;
							} else {
								j++;
								myCurrentContent = myCurrentContent + myDelimiter + tmpArray[j];
							}
						} else {
							tmpResult = tmpResult.concat(myCurrentContent.replace(/@ESCAPEDDOUBLEQUOTES@/g , '\"').replace(/@ESCAPEDCOMMA@/g , "\,").replace(/@ESCAPEDSEMICOLON@/g , "\;"));
							break;
						}
					}
				}
				result.push(tmpResult);
			}
			return {result: result, delimiter: myDelimiter};
		},

		addToCardBookMenuSubMenu: function(aMenuName, aIdentityKey, aCallback) {
			try {
				var ABInclRestrictions = {};
				var ABExclRestrictions = {};
				var catInclRestrictions = {};
				var catExclRestrictions = {};

				function _loadRestrictions(aIdentityKey) {
					var result = [];
					result = cardbookPreferences.getAllRestrictions();
					ABInclRestrictions = {};
					ABExclRestrictions = {};
					catInclRestrictions = {};
					catExclRestrictions = {};
					if (aIdentityKey == "") {
						ABInclRestrictions["length"] = 0;
						return;
					}
					for (var i = 0; i < result.length; i++) {
						var resultArray = result[i].split("::");
						if ((resultArray[0] == "true") && ((resultArray[2] == aIdentityKey) || (resultArray[2] == "allMailAccounts"))) {
							if (resultArray[1] == "include") {
								ABInclRestrictions[resultArray[3]] = 1;
								if (resultArray[4] && resultArray[4] != null && resultArray[4] !== undefined && resultArray[4] != "") {
									if (!(catInclRestrictions[resultArray[3]])) {
										catInclRestrictions[resultArray[3]] = {};
									}
									catInclRestrictions[resultArray[3]][resultArray[4]] = 1;
								}
							} else {
								if (resultArray[4] && resultArray[4] != null && resultArray[4] !== undefined && resultArray[4] != "") {
									if (!(catExclRestrictions[resultArray[3]])) {
										catExclRestrictions[resultArray[3]] = {};
									}
									catExclRestrictions[resultArray[3]][resultArray[4]] = 1;
								} else {
									ABExclRestrictions[resultArray[3]] = 1;
								}
							}
						}
					}
					ABInclRestrictions["length"] = cardbookUtils.sumElements(ABInclRestrictions);
				};

				_loadRestrictions(aIdentityKey);

				var myPopup = document.getElementById(aMenuName);
				while (myPopup.hasChildNodes()) {
					myPopup.removeChild(myPopup.firstChild);
				}
				for (var i = 0; i < cardbookRepository.cardbookAccounts.length; i++) {
					if (cardbookRepository.cardbookAccounts[i][1] && cardbookRepository.cardbookAccounts[i][5] && !cardbookRepository.cardbookAccounts[i][7] && (cardbookRepository.cardbookAccounts[i][6] != "SEARCH")) {
						var myDirPrefId = cardbookRepository.cardbookAccounts[i][4];
						if (cardbookRepository.verifyABRestrictions(myDirPrefId, "allAddressBooks", ABExclRestrictions, ABInclRestrictions)) {
							var menuItem = document.createElement("menuitem");
							menuItem.setAttribute("id", cardbookRepository.cardbookAccounts[i][4]);
							menuItem.addEventListener("command", function(aEvent) {
									aCallback(this.id);
									aEvent.stopPropagation();
								}, false);
							menuItem.setAttribute("label", cardbookRepository.cardbookAccounts[i][0]);
							myPopup.appendChild(menuItem);
						}
					}
				}
			}
			catch (e) {
				var errorTitle = "addToCardBookMenuSubMenu";
				Services.prompt.alert(null, errorTitle, e);
			}
		},

		connectCardsFromChatButton: function(aButton) {
			try {
				var myPopup = document.getElementById(aButton.id + "MenuPopup");
				if (myPopup.childNodes.length == 0) {
					return;
				} else if (myPopup.childNodes.length == 1) {
					myPopup.firstChild.doCommand();
				} else {
					myPopup.openPopup(aButton, 'after_start', 0, 0, false, false);
				}
			}
			catch (e) {
				var errorTitle = "connectCardsFromChatButton";
				Services.prompt.alert(null, errorTitle, e);
			}
		},

		addCardToIMPPMenuSubMenu: function(aCard, aMenuName) {
			try {
				if (!document.getElementById(aMenuName)) {
					return;
				}
				var myPopup = document.getElementById(aMenuName);
				var myMenu = document.getElementById(aMenuName.replace("MenuPopup", ""));
				while (myPopup.hasChildNodes()) {
					myPopup.removeChild(myPopup.firstChild);
				}
				
				myMenu.disabled = true;
				if (aCard != null && aCard !== undefined && aCard != "") {
					var telProtocolLine = "";
					try {
						var telProtocolLine = cardbookPreferences.getStringPref("extensions.cardbook.tels.0");
					}
					catch(e) {
					}
					var rowNumber = 0;
					if (telProtocolLine != "") {
						var telProtocolLineArray = telProtocolLine.split(':');
						var telLabel = telProtocolLineArray[1];
						var telProtocol = telProtocolLineArray[2];
						var myTels = cardbookUtils.getPrefAddressFromCard(aCard, "tel", cardbookRepository.preferIMPPPref);
						for (var i = 0; i < myTels.length; i++) {
							var menuItem = document.createElement("menuitem");
							var myRegexp = new RegExp("^" + telProtocol + ":");
							var myAddress = myTels[i].replace(myRegexp, "");
							menuItem.setAttribute("id", rowNumber);
							menuItem.addEventListener("command", function(aEvent) {
									cardbookUtils.openTel(this.value);
									aEvent.stopPropagation();
								}, false);
							menuItem.setAttribute("label", telLabel + ": " + myAddress);
							menuItem.setAttribute("value", myAddress);
							myPopup.appendChild(menuItem);
							rowNumber++;
							myMenu.disabled = false;
						}
					}
					var myIMPPs = cardbookUtils.getPrefAddressFromCard(aCard, "impp", cardbookRepository.preferIMPPPref);
					for (var i = 0; i < myIMPPs.length; i++) {
						var serviceProtocol = cardbookTypes.getIMPPProtocol([myIMPPs[i]]);
						var serviceLine = [];
						serviceLine = cardbookTypes.getIMPPLineForProtocol(serviceProtocol)
						if (serviceLine[0]) {
							var menuItem = document.createElement("menuitem");
							var myRegexp = new RegExp("^" + serviceLine[2] + ":");
							var myAddress = myIMPPs[i].replace(myRegexp, "");
							menuItem.setAttribute("id", rowNumber);
							menuItem.addEventListener("command", function(aEvent) {
									cardbookUtils.openExternalURL(cardbookUtils.formatIMPPForOpenning(this.value));
									aEvent.stopPropagation();
								}, false);
							menuItem.setAttribute("label", serviceLine[1] + ": " + myAddress);
							menuItem.setAttribute("value", serviceLine[2] + ":" + myAddress);
							myPopup.appendChild(menuItem);
							rowNumber++;
							myMenu.disabled = false;
						}
					}
				}
				if (!myPopup.hasChildNodes()) {
					myMenu.disabled=true;
				}
			}
			catch (e) {
				var errorTitle = "addCardToIMPPMenuSubMenu";
				Services.prompt.alert(null, errorTitle, e);
			}
		},

		addCardsToCategoryMenuSubMenu: function(aMenuName) {
			try {
				var myPopup = document.getElementById(aMenuName);
				var myMenu = document.getElementById(aMenuName.replace("MenuPopup", ""));
				for (let i = myPopup.childNodes.length; i > 2; --i) {
					myPopup.lastChild.remove();
				}

				var listOfDirPrefId = cardbookUtils.getSelectedCardsDirPrefId();
				var selectedUid = cardbookUtils.getSelectedCardsId();
				var useColor = cardbookPreferences.getStringPref("extensions.cardbook.useColor");
				if (selectedUid.length > 0 && listOfDirPrefId.length == 1) {
					var myDirPrefId = listOfDirPrefId[0];
					var myCategoryList = cardbookUtils.cleanCategories(cardbookRepository.cardbookAccountsCategories[myDirPrefId]);
					for (category of myCategoryList) {
						var item = document.createElement("menuitem");
						item.setAttribute("id", category);
						item.setAttribute("type", "checkbox");
						item.setAttribute("class", "menuitem-iconic cardbookCategoryMenuClass");
						if (category in cardbookRepository.cardbookCategoryColors && useColor != "nothing") {
							item.setAttribute("colorType", 'category_' + cardbookUtils.formatCategoryForCss(category));
						}
						item.addEventListener("command", function(aEvent) {
								if (this.getAttribute("checked") == "true") {
									wdw_cardbook.addCategoryToSelectedCards(this.id, false);
								} else {
									wdw_cardbook.removeCategoryFromSelectedCards(this.id);
								}
								aEvent.stopPropagation();
							}, false);
						item.setAttribute("label", category);
						item.setAttribute("checked", "false");
						myPopup.appendChild(item);
					}
					if (selectedUid.length == 1) {
						var myCard = cardbookRepository.cardbookCards[selectedUid[0]];
						for (var i = 0; i < myCard.categories.length; i++) {
							var myMenuItem = document.getElementById(myCard.categories[i]);
							myMenuItem.setAttribute("checked", "true");
						}
					}
				}
			}
			catch (e) {
				var errorTitle = "addCardToCategoryMenuSubMenu";
				Services.prompt.alert(null, errorTitle, e);
			}
		},

		isThereNetworkAccountToSync: function() {
			for (var account of cardbookRepository.cardbookAccounts) {
				if (account[1] && account[5] && cardbookUtils.isMyAccountRemote(account[6])) {
					return true;
				}
			}
			return false;
		},

		isMyAccountSyncing: function (aPrefId) {
			if ((cardbookRepository.cardbookSyncMode[aPrefId] != null && cardbookRepository.cardbookSyncMode[aPrefId] !== undefined && cardbookRepository.cardbookSyncMode[aPrefId] != "")
				&& (cardbookRepository.cardbookSyncMode[aPrefId] == 1)) {
					return true;
			}
			return false;
		},
		
		isMyAccountRemote: function (aType) {
			switch(aType) {
				case "STANDARD":
				case "DIRECTORY":
				case "FILE":
				case "LOCALDB":
				case "SEARCH":
					return false;
					break;
			};
			return true;
		},
		
		isMyAccountLocal: function (aType) {
			return !cardbookUtils.isMyAccountRemote(aType);
		},
		
		openEditionWindow: function(aCard, aMode) {
			try {
				var windowsList = Services.wm.getEnumerator("CardBook:contactEditionWindow");
				var found = false;
				while (windowsList.hasMoreElements()) {
					var myWindow = windowsList.getNext();
					if (myWindow.arguments[0] && myWindow.arguments[0].cardIn && myWindow.arguments[0].cardIn.cbid == aCard.cbid) {
						myWindow.focus();
						found = true;
						break;
					}
				}
				if (!found) {
					var myArgs = {cardIn: aCard, cardOut: {}, editionMode: aMode, cardEditionAction: "", editionCallback: cardbookUtils.openEditionWindowSave};
					var myWindow = window.openDialog("chrome://cardbook/content/cardEdition/wdw_cardEdition.xul", "", cardbookRepository.windowParams, myArgs);
				}
			}
			catch (e) {
				wdw_cardbooklog.updateStatusProgressInformation("cardbookUtils.openEditionWindow error : " + e, "Error");
			}
		},

		openEditionWindowSave: function(aOrigCard, aOutCard, aMode) {
			try {
				switch (aMode) {
					// case "EditList":
					// case "EditContact":
					// case "CreateContact":
					// case "CreateList":
					// case "AddEmail":
					case "ViewList":
					case "ViewContact":
						return;
						break;
				}
				if (cardbookRepository.cardbookCards[aOutCard.dirPrefId+"::"+aOutCard.uid]) {
					var myTopic = "cardModified";
				} else {
					var myTopic = "cardCreated";
				}
				var myActionId = cardbookActions.startAction(myTopic, [aOutCard.fn]);
				cardbookRepository.saveCard(aOrigCard, aOutCard, myActionId, true);
				cardbookActions.endAction(myActionId);
			}
			catch (e) {
				wdw_cardbooklog.updateStatusProgressInformation("cardbookUtils.openEditionWindowSave error : " + e, "Error");
			}
		},

		openConfigurationWindow: function(aTab) {
			try {
				var found = false;
				var myWindow = Services.wm.getMostRecentWindow("CardBook:configurationWindow");
				if (myWindow) {
					myWindow.focus();
					if (aTab) {
						myWindow.document.documentElement.showPane(document.getElementById(aTab));
					}
					found = true;
				}
				if (!found) {
					var myArgs = {showTab: aTab};
					var MyWindows = window.openDialog("chrome://cardbook/content/configuration/wdw_cardbookConfiguration.xul", "", cardbookRepository.windowParams, myArgs);
				}
			}
			catch (e) {
				wdw_cardbooklog.updateStatusProgressInformation("cardbookUtils.openConfigurationWindow error : " + e, "Error");
			}
		},

		setCardUUID: function (aCard) {
			var result = cardbookUtils.getUUID();
			if (aCard.dirPrefId != null && aCard.dirPrefId !== undefined && aCard.dirPrefId != "") {
				if (cardbookPreferences.getUrnuuid(aCard.dirPrefId)) {
					aCard.uid = "urn:uuid:" + result;
				} else {
					aCard.uid = result;
				}
			} else {
				aCard.uid = result;
			}
			aCard.cbid = aCard.dirPrefId + "::" + aCard.uid;
		},

		getUUID: function () {
			var uuidGen = Components.classes["@mozilla.org/uuid-generator;1"].getService(Components.interfaces.nsIUUIDGenerator);
			return uuidGen.generateUUID().toString().replace(/[{}]/g, '');
		},

		decodeURL: function (aURL) {
			var relative = aURL.match("(https?)(://[^/]*)/([^#?]*)");
			if (relative && relative[3]) {
				var relativeHrefArray = [];
				relativeHrefArray = relative[3].split("/");
				for (var i = 0; i < relativeHrefArray.length; i++) {
					relativeHrefArray[i] = decodeURIComponent(relativeHrefArray[i]);
				}
				return relative[1] + relative[2] + "/" + relativeHrefArray.join("/");
			} else {
				return aURL;
			}
		},

		fromValidationToArray: function (aDirPrefId, aType) {
			var aTargetArray = [];
			for (var url in cardbookRepository.cardbookServerValidation[aDirPrefId]) {
				if (url == "length" || url == "user") {
					continue;
				}
				if (cardbookRepository.cardbookServerValidation[aDirPrefId][url].forget) {
					continue;
				}
				if (cardbookRepository.cardbookServerValidation[aDirPrefId][url].displayName && cardbookRepository.cardbookServerValidation[aDirPrefId][url].displayName != null && 
					cardbookRepository.cardbookServerValidation[aDirPrefId][url].displayName !== undefined && cardbookRepository.cardbookServerValidation[aDirPrefId][url].displayName != "") {
					aTargetArray.push([aType, url, cardbookRepository.cardbookServerValidation[aDirPrefId].user, cardbookRepository.cardbookServerValidation[aDirPrefId][url].displayName,
									cardbookRepository.cardbookServerValidation[aDirPrefId][url].version, "", "", false]);
				} else {
					aTargetArray.push([aType, url, cardbookRepository.cardbookServerValidation[aDirPrefId].user, cardbookRepository.cardbookServerValidation[aDirPrefId].user,
									cardbookRepository.cardbookServerValidation[aDirPrefId][url].version, "", "", false]);
				}
			}
			return aTargetArray;
		},

		notifyObservers: function (aTopic, aParam) {
			if (aTopic != null && aTopic !== undefined && aTopic != "") {
				Services.obs.notifyObservers(null, "cardbook." + aTopic, aParam);
			}
		},

		cleanWebArray: function (aArray) {
			var cleanArrayArray = [];
			for (var i = 0; i < aArray.length; i++) {
				if (aArray[i].startsWith("refresh_token=")) {
					cleanArrayArray.push("refresh_token=*****");
				} else {
					cleanArrayArray.push(aArray[i]);
				}
			}
			return cleanArrayArray.join('&');
		},

		cleanWebObject: function (aObject) {
			var cleanObjectArray = [];
			for (var key in aObject) {
				if (key == "access_token" || key == "refresh_token") {
					cleanObjectArray.push(key + ': "*****"');
				} else if (key == "Authorization") {
					cleanObjectArray.push(key + ': "' + aObject[key].replace(/^Basic (.*)/, 'Basic ').replace(/^Digest (.*)/, 'Digest ') + '"*****"');
				} else {
					cleanObjectArray.push(key + ': "' + aObject[key] + '"');
				}
			}
			return cleanObjectArray.join(', ');
		},
	
		setColumnsStateForAccount: function (aDirPrefId) {
			if (cardbookRepository.cardbookSearchMode === "SEARCH") {
				return;
			}
			var columnStatesString = cardbookPreferences.getDisplayedColumns(aDirPrefId);
			var columnStatesArray = columnStatesString.split(',');

			cardbookUtils.setAccountColumnsState();
			cardbookUtils.setColumnsState(columnStatesArray);
		},

		// this function is only there as a workaround for Thunderbird 60
		// the dummy column for the scrollbar is no set in the correct ordinal
		setAccountColumnsState: function () {
			var colChildren = document.getElementById("accountsOrCatsTreecols").children;
			var aColumnStatesArray = ["accountEnabled", "accountTypeCheckbox", "accountColor", "accountName", "accountStatusCheckbox", "dummyForScroll"];
			var myHiddenOrdinal = aColumnStatesArray.length * 2 - 1;
			for (let i = 0; i < colChildren.length; i++) {
				var colChild = colChildren[i];
				if (colChild == null) {
					continue;
				}
				// We only care about treecols.  The splitters do not need to be marked
				//  hidden or un-hidden.
				if (colChild.tagName == "treecol") {
					var myIndex = aColumnStatesArray.indexOf(colChild.id);
					if (myIndex != -1) {
						var myShownOrdinal = 1 + 2 * myIndex;
						if (colChild.getAttribute("ordinal") != myShownOrdinal) {
							colChild.setAttribute("ordinal", myShownOrdinal);
						}
						if (colChild.getAttribute("hidden") == "true") {
							colChild.removeAttribute("hidden");
						}
					} else {
						if (colChild.getAttribute("ordinal") != myHiddenOrdinal) {
							colChild.setAttribute("ordinal", myHiddenOrdinal);
						}
						if (colChild.getAttribute("hidden") != "true") {
							colChild.setAttribute("hidden", "true");
						}
						myHiddenOrdinal = myHiddenOrdinal + 2;
					}
				}
			}
		},

		setColumnsState: function (aColumnStatesArray) {
			cardbookRepository.cardbookReorderMode = "REORDER";
			var colChildren = document.getElementById("cardsTreecols").children;
			var myHiddenOrdinal = aColumnStatesArray.length * 2 - 1;
			for (let i = 0; i < colChildren.length; i++) {
				var colChild = colChildren[i];
				if (colChild == null) {
					continue;
				}
				// We only care about treecols.  The splitters do not need to be marked
				//  hidden or un-hidden.
				if (colChild.tagName == "treecol") {
					var myIndex = -1;
					var myWidth = -1;
					for (let j = 0; j < aColumnStatesArray.length; j++) {
						var myColumnArray = aColumnStatesArray[j].split(":");
						if (colChild.id == myColumnArray[0]) {
							myIndex = j;
							if (myColumnArray[1] && myColumnArray[1] != "") {
								myWidth = myColumnArray[1];
							}
							break;
						}
					}
					if (myIndex != -1) {
						var myShownOrdinal = 1 + 2 * myIndex;
						if (colChild.getAttribute("ordinal") != myShownOrdinal) {
							colChild.setAttribute("ordinal", myShownOrdinal);
						}
						if (colChild.getAttribute("hidden") == "true") {
							colChild.removeAttribute("hidden");
						}
						if (myWidth != -1) {
							colChild.setAttribute("width", myWidth);
						}
					} else {
						if (colChild.getAttribute("ordinal") != myHiddenOrdinal) {
							colChild.setAttribute("ordinal", myHiddenOrdinal);
						}
						if (colChild.getAttribute("hidden") != "true") {
							colChild.setAttribute("hidden", "true");
						}
						myHiddenOrdinal = myHiddenOrdinal + 2;
					}
				}
			}
			cardbookRepository.cardbookReorderMode = "NOREORDER";
		},
  
		getColumnsState: function () {
			var columnStates = [];
			var colChildren = document.getElementById("cardsTreecols").children;
			for (let i = 0; i < colChildren.length; i++) {
				var colChild = colChildren[i];
				if (colChild.tagName != "treecol") {
					continue;
				}
				if (colChild.getAttribute("hidden") != "true") {
					columnStates.push([colChild.id + ":" + colChild.getAttribute("width"), colChild.getAttribute("ordinal")]);
				}
			}
			columnStates = cardbookUtils.sortArrayByNumber(columnStates,1,1);
			var result = [];
			for (let i = 0; i < columnStates.length; i++) {
				result.push(columnStates[i][0]);
			}
			return result.join(',');
		},

		saveColumnsState: function () {
			if (cardbookRepository.cardbookSearchMode === "SEARCH") {
				return;
			}
			var myTree = document.getElementById('accountsOrCatsTree');
			if (myTree.currentIndex != -1) {
				var myAccountId = cardbookUtils.getAccountId(myTree.view.getCellText(myTree.currentIndex, {id: "accountId"}));
				cardbookPreferences.setDisplayedColumns(myAccountId, cardbookUtils.getColumnsState());
			}
		},

		getBroadcasterOnCardBook: function () {
			if (document.getElementById('cardboookModeBroadcasterTab')) {
				if (document.getElementById('cardboookModeBroadcasterTab').getAttribute('mode') == 'cardbook') {
					return true;
				}
			} else if (document.getElementById('cardboookModeBroadcasterWindow')) {
				if (document.getElementById('cardboookModeBroadcasterWindow').getAttribute('mode') == 'cardbook') {
					return true;
				}
			}
			return false;
		},

		formatStringForOutput: function(aStringCode, aValuesArray, aErrorCode) {
			if (aValuesArray) {
				if (aErrorCode) {
					wdw_cardbooklog.updateStatusProgressInformation(cardbookRepository.strBundle.formatStringFromName(aStringCode, aValuesArray, aValuesArray.length), aErrorCode);
				} else {
					wdw_cardbooklog.updateStatusProgressInformation(cardbookRepository.strBundle.formatStringFromName(aStringCode, aValuesArray, aValuesArray.length));
				}
			} else {
				if (aErrorCode) {
					wdw_cardbooklog.updateStatusProgressInformation(cardbookRepository.strBundle.GetStringFromName(aStringCode), aErrorCode);
				} else {
					wdw_cardbooklog.updateStatusProgressInformation(cardbookRepository.strBundle.GetStringFromName(aStringCode));
				}
			}
		}

	};

	var loader = Services.scriptloader;
	loader.loadSubScript("chrome://cardbook/content/cardbookDates.js");
	loader.loadSubScript("chrome://cardbook/content/cardbookMailPopularity.js");
	loader.loadSubScript("chrome://cardbook/content/cardbookSynchronization.js");
	loader.loadSubScript("chrome://cardbook/content/preferences/cardbookPreferences.js");
	loader.loadSubScript("chrome://cardbook/content/wdw_log.js");
};
