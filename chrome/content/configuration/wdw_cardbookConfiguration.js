if ("undefined" == typeof(wdw_cardbookConfiguration)) {
	try {
		ChromeUtils.import("resource:///modules/mailServices.js");
		ChromeUtils.import("resource://gre/modules/Services.jsm");
		ChromeUtils.import("resource://gre/modules/AddonManager.jsm");
		ChromeUtils.import("chrome://cardbook/content/cardbookRepository.js");
	}
	catch(e) {
		Components.utils.import("resource:///modules/mailServices.js");
		Components.utils.import("resource://gre/modules/Services.jsm");
		Components.utils.import("resource://gre/modules/AddonManager.jsm");
		Components.utils.import("chrome://cardbook/content/cardbookRepository.js");
	}

	var wdw_cardbookConfiguration = {

		allCustomFields: {},
		allIMPPs: {},
		allTypes: {},
		allOrg: [],
		allRestrictions: [],
		allEmailsCollections: [],
		allVCards: [],
		allDiscoveryAccounts: [],
		allAddressbooks: [],
		allCalendars: [],
		preferEmailPrefOld: false,
		encryptionPrefOld: false,
		autocompleteRestrictSearchFields: "",
		
		customFieldCheck: function (aTextBox) {
			var myValue = aTextBox.value.trim();
			if (myValue == "") {
				aTextBox.value = "X-";
			} else {
				aTextBox.value = myValue.toUpperCase();
			}
		},

		sortTreesFromCol: function (aEvent, aColumn, aTreeName) {
			if (aEvent.button == 0) {
				wdw_cardbookConfiguration.sortTrees(aColumn, aTreeName);
			}
		},

		sortTrees: function (aColumn, aTreeName) {
			var myTree = document.getElementById(aTreeName);
			if (aColumn) {
				if (myTree.currentIndex !== -1) {
					var mySelectedValue = myTree.view.getCellText(myTree.currentIndex, {id: aColumn.id});
				}
			}

			var columnName;
			var columnArray;
			var order = myTree.getAttribute("sortDirection") == "ascending" ? 1 : -1;
			
			// if the column is passed and it's already sorted by that column, reverse sort
			if (aColumn) {
				columnName = aColumn.id;
				if (myTree.getAttribute("sortResource") == columnName) {
					order *= -1;
				}
			} else {
				columnName = myTree.getAttribute("sortResource");
			}
			switch(columnName) {
				case "accountsRestrictionsMailName":
					columnArray=2;
					break;
				case "accountsRestrictionsABName":
					columnArray=4;
					break;
				case "accountsRestrictionsCatName":
					columnArray=6;
					break;
				case "accountsRestrictionsIncludeName":
					columnArray=8;
					break;
				case "typesLabel":
					columnArray=0;
					break;
				case "emailsCollectionMailName":
					columnArray=2;
					break;
				case "emailsCollectionABName":
					columnArray=4;
					break;
				case "emailsCollectionCatName":
					columnArray=6;
					break;
				case "emailsCollectionIncludeName":
					columnArray=8;
					break;
				case "accountsVCardsMailName":
					columnArray=2;
					break;
				case "accountsVCardsFn":
					columnArray=4;
					break;
				case "accountsVCardsFileName":
					columnArray=7;
					break;
				case "IMPPCode":
					columnArray=0;
					break;
				case "IMPPLabel":
					columnArray=1;
					break;
				case "IMPPProtocol":
					columnArray=2;
					break;
				case "customFieldsCode":
					columnArray=0;
					break;
				case "customFieldsLabel":
					columnArray=1;
					break;
				case "customFieldsRank":
					columnArray=2;
					break;
				case "orgLabel":
					columnArray=0;
					break;
				case "orgRank":
					columnArray=1;
					break;
				case "discoveryAccountsName":
					columnArray=1;
					break;
				case "addressbooksName":
					columnArray=1;
					break;
				case "calendarsName":
					columnArray=1;
					break;
			}
			if (aTreeName == "accountsVCardsTree") {
				var myData = wdw_cardbookConfiguration.allVCards;
			} else if (aTreeName == "accountsRestrictionsTree") {
				var myData = wdw_cardbookConfiguration.allRestrictions;
			} else if (aTreeName == "typesTree") {
				if (wdw_cardbookConfiguration.allTypes[document.getElementById('ABtypesCategoryRadiogroup').selectedItem.value]) {
					var myData = wdw_cardbookConfiguration.allTypes[document.getElementById('ABtypesCategoryRadiogroup').selectedItem.value][document.getElementById('typesCategoryRadiogroup').selectedItem.value];
				} else {
					return;
				}
			} else if (aTreeName == "emailsCollectionTree") {
				var myData = wdw_cardbookConfiguration.allEmailsCollections;
			} else if (aTreeName == "IMPPsTree") {
				var myData = wdw_cardbookConfiguration.allIMPPs[document.getElementById('imppsCategoryRadiogroup').selectedItem.value];
			} else if (aTreeName == "customFieldsTree") {
				var myData = wdw_cardbookConfiguration.allCustomFields[document.getElementById('customFieldsCategoryRadiogroup').selectedItem.value];
			} else if (aTreeName == "orgTree") {
				var myData = wdw_cardbookConfiguration.allOrg;
			} else if (aTreeName == "discoveryAccountsTree") {
				var myData = wdw_cardbookConfiguration.allDiscoveryAccounts;
			} else if (aTreeName == "addressbooksTree") {
				var myData = wdw_cardbookConfiguration.allAddressbooks;
			} else if (aTreeName == "calendarsTree") {
				var myData = wdw_cardbookConfiguration.allCalendars;
			}
			
			if (myData && myData.length) {
				myData = cardbookUtils.sortMultipleArrayByString(myData,columnArray,order);
			}

			//setting these will make the sort option persist
			myTree.setAttribute("sortDirection", order == 1 ? "ascending" : "descending");
			myTree.setAttribute("sortResource", columnName);
			
			if (aTreeName == "accountsVCardsTree") {
				wdw_cardbookConfiguration.displayVCards();
			} else if (aTreeName == "accountsRestrictionsTree") {
				wdw_cardbookConfiguration.displayRestrictions();
			} else if (aTreeName == "typesTree") {
				wdw_cardbookConfiguration.displayTypes();
			} else if (aTreeName == "emailsCollectionTree") {
				wdw_cardbookConfiguration.displayEmailsCollection();
			} else if (aTreeName == "IMPPsTree") {
				wdw_cardbookConfiguration.displayIMPPs();
			} else if (aTreeName == "customFieldsTree") {
				wdw_cardbookConfiguration.displayCustomFields();
			} else if (aTreeName == "orgTree") {
				wdw_cardbookConfiguration.displayOrg();
			} else if (aTreeName == "discoveryAccountsTree") {
				wdw_cardbookConfiguration.displayDiscoveryAccounts();
			} else if (aTreeName == "addressbooksTree") {
				wdw_cardbookConfiguration.displayAddressbooks();
			} else if (aTreeName == "calendarsTree") {
				wdw_cardbookConfiguration.displayCalendars();
			}
			
			//set the appropriate attributes to show to indicator
			var cols = myTree.getElementsByTagName("treecol");
			for (var i = 0; i < cols.length; i++) {
				cols[i].removeAttribute("sortDirection");
			}
			document.getElementById(columnName).setAttribute("sortDirection", order == 1 ? "ascending" : "descending");

			// select back
			if (aColumn && mySelectedValue) {
				for (var i = 0; i < myTree.view.rowCount; i++) {
					if (myTree.view.getCellText(i, {id: aColumn.id}) == mySelectedValue) {
						myTree.view.selection.rangedSelect(i,i,true);
						found = true
						foundIndex = i;
						break;
					}
				}
			}
		},

		doubleClickTree: function (aEvent, aTreeName) {
			var myTree = document.getElementById(aTreeName);
			var row = { }, col = { }, child = { };
			myTree.treeBoxObject.getCellAt(aEvent.clientX, aEvent.clientY, row, col, child);
			if (row.value != -1) {
				if (aTreeName == "accountsVCardsTree") {
					wdw_cardbookConfiguration.renameVCard();
				} else if (aTreeName == "accountsRestrictionsTree") {
					wdw_cardbookConfiguration.renameRestriction();
				} else if (aTreeName == "typesTree") {
					wdw_cardbookConfiguration.renameType();
				} else if (aTreeName == "emailsCollectionTree") {
					wdw_cardbookConfiguration.renameEmailsCollection();
				} else if (aTreeName == "IMPPsTree") {
					wdw_cardbookConfiguration.renameIMPP();
				} else if (aTreeName == "customFieldsTree") {
					wdw_cardbookConfiguration.renameCustomFields();
				} else if (aTreeName == "orgTree") {
					wdw_cardbookConfiguration.renameOrg();
				}
			} else {
				if (aTreeName == "accountsVCardsTree") {
					wdw_cardbookConfiguration.addVCard();
				} else if (aTreeName == "accountsRestrictionsTree") {
					wdw_cardbookConfiguration.addRestriction();
				} else if (aTreeName == "typesTree") {
					wdw_cardbookConfiguration.addType();
				} else if (aTreeName == "emailsCollectionTree") {
					wdw_cardbookConfiguration.addEmailsCollection();
				} else if (aTreeName == "IMPPsTree") {
					wdw_cardbookConfiguration.addIMPP();
				} else if (aTreeName == "customFieldsTree") {
					wdw_cardbookConfiguration.addCustomFields();
				} else if (aTreeName == "orgTree") {
					wdw_cardbookConfiguration.addOrg();
				}
			}
		},

		loadTitle: function () {
			document.title = cardbookRepository.strBundle.GetStringFromName("cardbookPrefTitle") + " (" + cardbookRepository.addonVersion + ")";
		},

		autocompleteRestrictSearch: function () {
			document.getElementById('chooseAutocompleteRestrictSearchFieldsButton').disabled=!document.getElementById('autocompleteRestrictSearchCheckBox').checked;
			document.getElementById('resetAutocompleteRestrictSearchFieldsButton').disabled=!document.getElementById('autocompleteRestrictSearchCheckBox').checked;
		},

		translateSearchFields: function (aFieldList) {
			var myFieldArray = aFieldList.split('|');
			var result = [];
			for (var i = 0; i < myFieldArray.length; i++) {
				result.push(wdw_csvTranslator.getTranslatedField(myFieldArray[i]));
			}
			return cardbookUtils.cleanArray(result).join('|');
		},

		loadAutocompleteRestrictSearchFields: function () {
			wdw_cardbookConfiguration.autocompleteRestrictSearchFields = cardbookRepository.autocompleteRestrictSearchFields.join('|');
			if (wdw_cardbookConfiguration.autocompleteRestrictSearchFields == "") {
				wdw_cardbookConfiguration.autocompleteRestrictSearchFields = cardbookRepository.defaultAutocompleteRestrictSearchFields;
			}
			document.getElementById('autocompleteRestrictSearchFieldsTextBox').value = wdw_csvTranslator.translateFields(wdw_cardbookConfiguration.autocompleteRestrictSearchFields);
		},

		chooseAutocompleteRestrictSearchFieldsButton: function () {
			var myTemplate = wdw_csvTranslator.getTemplate(wdw_cardbookConfiguration.autocompleteRestrictSearchFields);
			var myArgs = {template: myTemplate, mode: "choice", includePref: false, lineHeader: true, columnSeparator: "", action: ""};
			var myWindow = window.openDialog("chrome://cardbook/content/csvTranslator/wdw_csvTranslator.xul", "", cardbookRepository.modalWindowParams, myArgs);
			if (myArgs.action == "SAVE") {
				var result = [];
				for (var i = 0; i < myArgs.template.length; i++) {
					result.push(myArgs.template[i][0]);
				}
				wdw_cardbookConfiguration.autocompleteRestrictSearchFields = result.join('|');
				document.getElementById('autocompleteRestrictSearchFieldsTextBox').value = wdw_csvTranslator.translateFields(wdw_cardbookConfiguration.autocompleteRestrictSearchFields);
			}
		},

		resetAutocompleteRestrictSearchFieldsButton: function () {
			wdw_cardbookConfiguration.autocompleteRestrictSearchFields = cardbookRepository.defaultAutocompleteRestrictSearchFields;
			document.getElementById('autocompleteRestrictSearchFieldsTextBox').value = wdw_csvTranslator.translateFields(wdw_cardbookConfiguration.autocompleteRestrictSearchFields);
		},

		validateAutocompleteRestrictSearchFields: function () {
			if (document.getElementById('autocompletionCheckBox').checked && document.getElementById('autocompleteRestrictSearchCheckBox').checked) {
				if ((wdw_cardbookConfiguration.autocompleteRestrictSearchFields != cardbookRepository.autocompleteRestrictSearchFields.join('|')) ||
					(document.getElementById('autocompleteRestrictSearchCheckBox').checked != cardbookRepository.autocompleteRestrictSearch)) {
					cardbookPreferences.setStringPref("extensions.cardbook.autocompleteRestrictSearchFields", wdw_cardbookConfiguration.autocompleteRestrictSearchFields);
					cardbookRepository.autocompleteRestrictSearch = document.getElementById('autocompleteRestrictSearchCheckBox').checked;
					cardbookRepository.autocompleteRestrictSearchFields = wdw_cardbookConfiguration.autocompleteRestrictSearchFields.split('|');
					cardbookRepository.cardbookCardShortSearch = {};
					for (j in cardbookRepository.cardbookCards) {
						let myCard = cardbookRepository.cardbookCards[j];
						cardbookRepository.addCardToShortSearch(myCard);
					}
				} else {
					cardbookRepository.autocompleteRestrictSearch = document.getElementById('autocompleteRestrictSearchCheckBox').checked;
				}
			} else {
				cardbookRepository.autocompleteRestrictSearch = document.getElementById('autocompleteRestrictSearchCheckBox').checked;
				cardbookRepository.cardbookCardShortSearch = {};
			}
		},

		loadPrefEmailPref: function () {
			wdw_cardbookConfiguration.preferEmailPrefOld = cardbookPreferences.getBoolPref("extensions.cardbook.preferEmailPref");
		},

		validatePrefEmailPref: function () {
			var myNewCheck = document.getElementById('preferEmailPrefCheckBox').checked;
			if (myNewCheck !== wdw_cardbookConfiguration.preferEmailPrefOld) {
				cardbookRepository.preferEmailPref = myNewCheck;
				for (j in cardbookRepository.cardbookCards) {
					var myCard = cardbookRepository.cardbookCards[j];
					if (!myCard.isAList) {
						var myNewEmails = cardbookUtils.getPrefAddressFromCard(myCard, "email", myNewCheck);
						if (myNewEmails.join(',') != myCard.emails.join(',')) {
							var myTempCard = new cardbookCardParser();
							cardbookUtils.cloneCard(myCard, myTempCard);
							cardbookRepository.saveCard(myCard, myTempCard, null, false);
						}
					}
				}
			}
		},

		loadEncryptionPref: function () {
			wdw_cardbookConfiguration.encryptionPrefOld = cardbookPreferences.getBoolPref("extensions.cardbook.localDataEncryption");
		},

		validateEncryptionPref: async function () {
			var myNewCheck = document.getElementById('localDataEncryptionEnabledCheckBox').checked;
			if (myNewCheck !== wdw_cardbookConfiguration.encryptionPrefOld) {
				if (myNewCheck) {
					cardbookIndexedDB.encryptDBs();
				} else {
					cardbookIndexedDB.decryptDBs();
				}
				cardbookPreferences.setStringPref("extensions.cardbook.localDataEncryption.validatedVersion", String(cardbookEncryptor.VERSION));
			}
		},

		loadAdrFormula: function () {
			var adrFormula = cardbookPreferences.getStringPref("extensions.cardbook.adrFormula");
			document.getElementById('adrFormulaTextBox').value = adrFormula.replace(/\n/g, "\\n").trim();
			var myLabel = [];
			myLabel.push("{{1}} : " + cardbookRepository.strBundle.GetStringFromName("postOfficeLabel"));
			myLabel.push("{{2}} : " + cardbookRepository.strBundle.GetStringFromName("extendedAddrLabel"));
			myLabel.push("{{3}} : " + cardbookRepository.strBundle.GetStringFromName("streetLabel"));
			myLabel.push("{{4}} : " + cardbookRepository.strBundle.GetStringFromName("localityLabel"));
			document.getElementById('adrFormula7').value = myLabel.join("    ");
			myLabel = [];
			myLabel.push("{{5}} : " + cardbookRepository.strBundle.GetStringFromName("regionLabel"));
			myLabel.push("{{6}} : " + cardbookRepository.strBundle.GetStringFromName("postalCodeLabel"));
			myLabel.push("{{7}} : " + cardbookRepository.strBundle.GetStringFromName("countryLabel"));
			document.getElementById('adrFormula8').value = myLabel.join("    ");
		},

		resetAdrFormula: function () {
			document.getElementById('adrFormulaTextBox').value = cardbookRepository.defaultAdrFormula.replace(/\n/g, "\\n").trim();
		},

		validateAdrFormula: function () {
			if (document.getElementById('adrFormulaTextBox').value == "") {
				wdw_cardbookConfiguration.resetAdrFormula();
			}
			// to be sure the pref is saved (resetting its value does not save the preference)
			cardbookPreferences.setStringPref("extensions.cardbook.adrFormula", document.getElementById('adrFormulaTextBox').value.replace(/\\n/g, "\n").trim());
		},

		loadEventEntryTitle: function () {
			var eventEntryTitle = cardbookPreferences.getStringPref("extensions.cardbook.eventEntryTitle");
			if (eventEntryTitle == "") {
				document.getElementById('calendarEntryTitleTextBox').value=cardbookRepository.strBundle.GetStringFromName("eventEntryTitleMessage");
			}
		},

		showTab: function () {
			if (window.arguments) {
				if (window.arguments[0].showTab != null && window.arguments[0].showTab !== undefined && window.arguments[0].showTab != "") {
					document.getElementById('wdw_cardbookConfigurationWindow').showPane(document.getElementById(window.arguments[0].showTab));
				}
			}
		},

		cardbookAutoComplete: function () {
			document.getElementById('autocompleteSortByPopularityCheckBox').disabled=!document.getElementById('autocompletionCheckBox').checked;
			document.getElementById('autocompleteProposeConcatEmailsCheckBox').disabled=!document.getElementById('autocompletionCheckBox').checked;
			document.getElementById('autocompleteShowAddressbookCheckBox').disabled=!document.getElementById('autocompletionCheckBox').checked;
			document.getElementById('autocompleteWithColorCheckBox').disabled=!document.getElementById('autocompletionCheckBox').checked;
			document.getElementById('autocompleteRestrictSearchCheckBox').disabled=!document.getElementById('autocompletionCheckBox').checked;
			if (document.getElementById('autocompletionCheckBox').checked && document.getElementById('autocompleteRestrictSearchCheckBox').checked) {
				document.getElementById('chooseAutocompleteRestrictSearchFieldsButton').disabled=false;
				document.getElementById('resetAutocompleteRestrictSearchFieldsButton').disabled=false;
			} else {
				document.getElementById('chooseAutocompleteRestrictSearchFieldsButton').disabled=true;
				document.getElementById('resetAutocompleteRestrictSearchFieldsButton').disabled=true;
			}
		},

		remindViaPopup: function () {
			if (document.getElementById('showPopupOnStartupCheckBox').checked || document.getElementById('showPeriodicPopupCheckBox').checked) {
				document.getElementById('showPopupEvenIfNoBirthdayCheckBox').disabled=false;
			} else {
				document.getElementById('showPopupEvenIfNoBirthdayCheckBox').disabled=true;
			}
			document.getElementById('periodicPopupTimeTextBox').disabled=!document.getElementById('showPeriodicPopupCheckBox').checked;
			document.getElementById('periodicPopupTimeLabel').disabled=!document.getElementById('showPeriodicPopupCheckBox').checked;
		},

		wholeDay: function () {
			document.getElementById('calendarEntryTimeTextBox').disabled=document.getElementById('calendarEntryWholeDayCheckBox').checked;
			document.getElementById('calendarEntryTimeLabel').disabled=document.getElementById('calendarEntryWholeDayCheckBox').checked;
		},

		LightningInstallation: function (aValue) {
			document.getElementById('calendarsGoupbox').disabled = aValue;
			document.getElementById('calendarsCheckbox').disabled = aValue;
			document.getElementById('calendarsTree').disabled = aValue;
			document.getElementById('numberOfDaysForWritingLabel').disabled = aValue;
			document.getElementById('numberOfDaysForWritingTextBox').disabled = aValue;
			document.getElementById('syncWithLightningOnStartupCheckBox').disabled = aValue;
			document.getElementById('calendarEntryTitleLabel').disabled = aValue;
			document.getElementById('calendarEntryTitleTextBox').disabled = aValue;
			if (!aValue) {
				if (document.getElementById('calendarEntryWholeDayCheckBox').checked) {
					document.getElementById('calendarEntryTimeTextBox').disabled=true;
					document.getElementById('calendarEntryTimeLabel').disabled=true;
				} else {
					document.getElementById('calendarEntryTimeTextBox').disabled=false;
					document.getElementById('calendarEntryTimeLabel').disabled=false;
				}
			} else {
				document.getElementById('calendarEntryWholeDayCheckBox').disabled = aValue;
				document.getElementById('calendarEntryTimeLabel').disabled = aValue;
				document.getElementById('calendarEntryTimeTextBox').disabled = aValue;
			}
			document.getElementById('calendarEntryAlarmLabel').disabled = aValue;
			document.getElementById('calendarEntryAlarmTextBox').disabled = aValue;
			document.getElementById('calendarEntryCategoriesLabel').disabled = aValue;
			document.getElementById('calendarEntryCategoriesTextBox').disabled = aValue;
		},

		loadDiscoveryAccounts: function () {
			var myPref = cardbookPreferences.getStringPref("extensions.cardbook.discoveryAccountsNameList");

			var tmpArray = cardbookDiscovery.getAllURLsToDiscover();
			wdw_cardbookConfiguration.allDiscoveryAccounts = [];

			var totalChecked = 0;
			for (var i = 0; i < tmpArray.length; i++) {
				if (myPref.includes(tmpArray[i][1])) {
					wdw_cardbookConfiguration.allDiscoveryAccounts.push([true, tmpArray[i][0], tmpArray[i][1]]);
					totalChecked++;
				} else {
					wdw_cardbookConfiguration.allDiscoveryAccounts.push([false, tmpArray[i][0], tmpArray[i][1]]);
				}
			}
			wdw_cardbookConfiguration.changeDiscoveryMainCheckbox(totalChecked);
		},
		
		displayDiscoveryAccounts: function () {
			var discoveryAccountsTreeView = {
				get rowCount() { return wdw_cardbookConfiguration.allDiscoveryAccounts.length; },
				isContainer: function(idx) { return false },
				cycleHeader: function(idx) { return false },
				getCellText: function(idx, column) {
					if (column.id == "discoveryAccountsSelect") return wdw_cardbookConfiguration.allDiscoveryAccounts[idx][0];
					else if (column.id == "discoveryAccountsName") return wdw_cardbookConfiguration.allDiscoveryAccounts[idx][1];
				},
				getCellValue: function(idx, column) {
					if (column.id == "discoveryAccountsSelect") return wdw_cardbookConfiguration.allDiscoveryAccounts[idx][0];
					else if (column.id == "discoveryAccountsName") return true;
				},
				setCellValue: function(idx, column) {
					if (column.id == "discoveryAccountsSelect") {
						wdw_cardbookConfiguration.allDiscoveryAccounts[idx][0] = !wdw_cardbookConfiguration.allDiscoveryAccounts[idx][0];
						wdw_cardbookConfiguration.changeDiscoveryCheckbox();
					}
				},
				isEditable: function(idx, column) {
					if (column.id == "discoveryAccountsSelect") return true;
					else return false;
				}
			}
			document.getElementById('discoveryAccountsTree').view = discoveryAccountsTreeView;
		},
		
		discoveryAccountsKeyup: function (aEvent) {
			switch (aEvent.key) {
				case " ":
					var myTree = document.getElementById('discoveryAccountsTree');
					var myIndex = myTree.currentIndex;
					if (myIndex != -1) {
						var myFirstRow = myTree.boxObject.getFirstVisibleRow();
						wdw_cardbookConfiguration.allDiscoveryAccounts[myIndex][0] = !wdw_cardbookConfiguration.allDiscoveryAccounts[myIndex][0];
						wdw_cardbookConfiguration.sortTrees(null, "discoveryAccountsTree");
						wdw_cardbookConfiguration.changeDiscoveryCheckbox();
						myTree.boxObject.scrollToRow(myFirstRow);
						myTree.view.selection.select(myIndex);
						aEvent.preventDefault();
					} else {
						return;
					}
			}
		},

		changeDiscoveryCheckbox: function () {
			var totalChecked = 0;
			for (var i = 0; i < wdw_cardbookConfiguration.allDiscoveryAccounts.length; i++) {
				if (wdw_cardbookConfiguration.allDiscoveryAccounts[i][0]) {
					totalChecked++;
				}
			}
			wdw_cardbookConfiguration.changeDiscoveryMainCheckbox(totalChecked);
		},

		changeDiscoveryMainCheckbox: function (aTotalChecked) {
			var myCheckBox = document.getElementById('discoveryAccountsCheckbox');
			if (aTotalChecked == wdw_cardbookConfiguration.allDiscoveryAccounts.length && aTotalChecked != 0) {
				myCheckBox.checked = true;
			} else {
				myCheckBox.checked = false;
			}
		},

		changedDiscoveryMainCheckbox: function () {
			var myCheckBox = document.getElementById('discoveryAccountsCheckbox');
			if (myCheckBox.getAttribute('checked') == "true") {
				var myState = true;
			} else {
				var myState = false;
			}
			var tmpArray = [];
			for (var i = 0; i < wdw_cardbookConfiguration.allDiscoveryAccounts.length; i++) {
				tmpArray.push([myState, wdw_cardbookConfiguration.allDiscoveryAccounts[i][1], wdw_cardbookConfiguration.allDiscoveryAccounts[i][2]]);
			}

			wdw_cardbookConfiguration.allDiscoveryAccounts = JSON.parse(JSON.stringify(tmpArray));
			wdw_cardbookConfiguration.sortTrees(null, "discoveryAccountsTree");
		},
		
		validateDiscoveryAccounts: function () {
			var tmpArray = [];
			for (var i = 0; i < wdw_cardbookConfiguration.allDiscoveryAccounts.length; i++) {
				if (wdw_cardbookConfiguration.allDiscoveryAccounts[i][0]) {
					tmpArray.push(wdw_cardbookConfiguration.allDiscoveryAccounts[i][2]);
				}
			}
			cardbookPreferences.setStringPref("extensions.cardbook.discoveryAccountsNameList", tmpArray.join(','));
		},

		loadAddressbooks: function () {
			var myPref = cardbookPreferences.getStringPref("extensions.cardbook.addressBooksNameList");

			var tmpArray = [];
			for (var i = 0; i < cardbookRepository.cardbookAccounts.length; i++) {
				if (cardbookRepository.cardbookAccounts[i][1] && cardbookRepository.cardbookAccounts[i][5] && cardbookRepository.cardbookAccounts[i][6] !== "SEARCH") {
					tmpArray.push([cardbookRepository.cardbookAccounts[i][0], cardbookRepository.cardbookAccounts[i][4]]);
				}
			}
			tmpArray = cardbookUtils.sortMultipleArrayByString(tmpArray,0,1);
			wdw_cardbookConfiguration.allAddressbooks = [];

			var totalChecked = 0;
			for (var i = 0; i < tmpArray.length; i++) {
				if ( (myPref.includes(tmpArray[i][1])) || (myPref == "allAddressBooks") ) {
					wdw_cardbookConfiguration.allAddressbooks.push([true, tmpArray[i][0], tmpArray[i][1]]);
					totalChecked++;
				} else {
					wdw_cardbookConfiguration.allAddressbooks.push([false, tmpArray[i][0], tmpArray[i][1]]);
				}
			}
			wdw_cardbookConfiguration.changeAddressbooksMainCheckbox(totalChecked);
		},
		
		displayAddressbooks: function () {
			var addressbooksTreeView = {
				get rowCount() { return wdw_cardbookConfiguration.allAddressbooks.length; },
				isContainer: function(idx) { return false },
				cycleHeader: function(idx) { return false },
				getCellText: function(idx, column) {
					if (column.id == "addressbooksSelect") return wdw_cardbookConfiguration.allAddressbooks[idx][0];
					else if (column.id == "addressbooksName") return wdw_cardbookConfiguration.allAddressbooks[idx][1];
				},
				getCellValue: function(idx, column) {
					if (column.id == "addressbooksSelect") return wdw_cardbookConfiguration.allAddressbooks[idx][0];
					else if (column.id == "addressbooksName") return true;
				},
				setCellValue: function(idx, column) {
					if (column.id == "addressbooksSelect") {
						wdw_cardbookConfiguration.allAddressbooks[idx][0] = !wdw_cardbookConfiguration.allAddressbooks[idx][0];
						wdw_cardbookConfiguration.changeAddressbooksCheckbox();
					}
				},
				isEditable: function(idx, column) {
					if (column.id == "addressbooksSelect") return true;
					else return false;
				}
			}
			document.getElementById('addressbooksTree').view = addressbooksTreeView;
		},
		
		addressbooksKeyup: function (aEvent) {
			switch (aEvent.key) {
				case " ":
					var myTree = document.getElementById('addressbooksTree');
					var myIndex = myTree.currentIndex;
					if (myIndex != -1) {
						var myFirstRow = myTree.boxObject.getFirstVisibleRow();
						wdw_cardbookConfiguration.allAddressbooks[myIndex][0] = !wdw_cardbookConfiguration.allAddressbooks[myIndex][0];
						wdw_cardbookConfiguration.sortTrees(null, "addressbooksTree");
						wdw_cardbookConfiguration.changeAddressbooksCheckbox();
						myTree.boxObject.scrollToRow(myFirstRow);
						myTree.view.selection.select(myIndex);
						aEvent.preventDefault();
					} else {
						return;
					}
			}
		},

		changeAddressbooksCheckbox: function () {
			var totalChecked = 0;
			for (var i = 0; i < wdw_cardbookConfiguration.allAddressbooks.length; i++) {
				if (wdw_cardbookConfiguration.allAddressbooks[i][0]) {
					totalChecked++;
				}
			}
			wdw_cardbookConfiguration.changeAddressbooksMainCheckbox(totalChecked);
		},

		changeAddressbooksMainCheckbox: function (aTotalChecked) {
			var myCheckBox = document.getElementById('addressbooksCheckbox');
			if (aTotalChecked == wdw_cardbookConfiguration.allAddressbooks.length && aTotalChecked != 0) {
				myCheckBox.checked = true;
			} else {
				myCheckBox.checked = false;
			}
		},

		changedAddressbooksMainCheckbox: function () {
			var myCheckBox = document.getElementById('addressbooksCheckbox');
			if (myCheckBox.getAttribute('checked') == "true") {
				var myState = true;
			} else {
				var myState = false;
			}
			var tmpArray = [];
			for (var i = 0; i < wdw_cardbookConfiguration.allAddressbooks.length; i++) {
				tmpArray.push([myState, wdw_cardbookConfiguration.allAddressbooks[i][1], wdw_cardbookConfiguration.allAddressbooks[i][2]]);
			}

			wdw_cardbookConfiguration.allAddressbooks = JSON.parse(JSON.stringify(tmpArray));
			wdw_cardbookConfiguration.sortTrees(null, "addressbooksTree");
		},
		
		validateAddressbooks: function () {
			var myCheckBox = document.getElementById('addressbooksCheckbox');
			if (myCheckBox.getAttribute('checked') == "true") {
				cardbookPreferences.setStringPref("extensions.cardbook.addressBooksNameList", "allAddressBooks");
			} else {
				var tmpArray = [];
				for (var i = 0; i < wdw_cardbookConfiguration.allAddressbooks.length; i++) {
					if (wdw_cardbookConfiguration.allAddressbooks[i][0]) {
						tmpArray.push(wdw_cardbookConfiguration.allAddressbooks[i][2]);
					}
				}
				cardbookPreferences.setStringPref("extensions.cardbook.addressBooksNameList", tmpArray.join(','));
			}
		},
		
		loadCalendars: function (addon) {
			if (addon && addon.isActive) {
				var myPref = cardbookPreferences.getStringPref("extensions.cardbook.calendarsNameList");

				var tmpArray = [];
				var calendarManager = Components.classes["@mozilla.org/calendar/manager;1"].getService(Components.interfaces.calICalendarManager);
				var calendars = calendarManager.getCalendars({});
				for (var prop in calendars) {
					var cal = calendars[prop];
					tmpArray.push([cal.name, cal.id]);
				}
				tmpArray = cardbookUtils.sortMultipleArrayByString(tmpArray,0,1);
				wdw_cardbookConfiguration.allCalendars = [];
			
				var totalChecked = 0;
				for (var i = 0; i < tmpArray.length; i++) {
					if ( (myPref.includes(tmpArray[i][1])) || (myPref == "allCalendars") ) {
						wdw_cardbookConfiguration.allCalendars.push([true, tmpArray[i][0], tmpArray[i][1]]);
						totalChecked++;
					} else {
						wdw_cardbookConfiguration.allCalendars.push([false, tmpArray[i][0], tmpArray[i][1]]);
					}
				}
				wdw_cardbookConfiguration.changeCalendarsMainCheckbox(totalChecked);
				wdw_cardbookConfiguration.LightningInstallation(false);
			} else {
				wdw_cardbookConfiguration.LightningInstallation(true);
			}
			wdw_cardbookConfiguration.sortTrees(null, "calendarsTree");
		},
		
		displayCalendars: function () {
			var calendarsTreeView = {
				get rowCount() { return wdw_cardbookConfiguration.allCalendars.length; },
				isContainer: function(idx) { return false },
				cycleHeader: function(idx) { return false },
				getCellText: function(idx, column) {
					if (column.id == "calendarsSelect") return wdw_cardbookConfiguration.allCalendars[idx][0];
					else if (column.id == "calendarsName") return wdw_cardbookConfiguration.allCalendars[idx][1];
				},
				getCellValue: function(idx, column) {
					if (column.id == "calendarsSelect") return wdw_cardbookConfiguration.allCalendars[idx][0];
					else if (column.id == "calendarsName") return true;
				},
				setCellValue: function(idx, column) {
					if (column.id == "calendarsSelect") {
						wdw_cardbookConfiguration.allCalendars[idx][0] = !wdw_cardbookConfiguration.allCalendars[idx][0];
						wdw_cardbookConfiguration.changeCalendarsCheckbox();
					}
				},
				isEditable: function(idx, column) {
					if (column.id == "calendarsSelect") return true;
					else return false;
				}
			}
			document.getElementById('calendarsTree').view = calendarsTreeView;
		},
		
		calendarsKeyup: function (aEvent) {
			switch (aEvent.key) {
				case " ":
					var myTree = document.getElementById('calendarsTree');
					var myIndex = myTree.currentIndex;
					if (myIndex != -1) {
						var myFirstRow = myTree.boxObject.getFirstVisibleRow();
						wdw_cardbookConfiguration.allCalendars[myIndex][0] = !wdw_cardbookConfiguration.allCalendars[myIndex][0];
						wdw_cardbookConfiguration.sortTrees(null, "calendarsTree");
						wdw_cardbookConfiguration.changeCalendarsCheckbox();
						myTree.boxObject.scrollToRow(myFirstRow);
						myTree.view.selection.select(myIndex);
						aEvent.preventDefault();
					} else {
						return;
					}
			}
		},

		changeCalendarsCheckbox: function () {
			var totalChecked = 0;
			for (var i = 0; i < wdw_cardbookConfiguration.allCalendars.length; i++) {
				if (wdw_cardbookConfiguration.allCalendars[i][0]) {
					totalChecked++;
				}
			}
			wdw_cardbookConfiguration.changeCalendarsMainCheckbox(totalChecked);
		},

		changeCalendarsMainCheckbox: function (aTotalChecked) {
			var myCheckBox = document.getElementById('calendarsCheckbox');
			if (aTotalChecked == wdw_cardbookConfiguration.allCalendars.length && aTotalChecked != 0) {
				myCheckBox.checked = true;
			} else {
				myCheckBox.checked = false;
			}
		},

		changedCalendarsMainCheckbox: function () {
			var myCheckBox = document.getElementById('calendarsCheckbox');
			if (myCheckBox.getAttribute('checked') == "true") {
				var myState = true;
			} else {
				var myState = false;
			}
			var tmpArray = [];
			for (var i = 0; i < wdw_cardbookConfiguration.allCalendars.length; i++) {
				tmpArray.push([myState, wdw_cardbookConfiguration.allCalendars[i][1], wdw_cardbookConfiguration.allCalendars[i][2]]);
			}

			wdw_cardbookConfiguration.allCalendars = JSON.parse(JSON.stringify(tmpArray));
			wdw_cardbookConfiguration.sortTrees(null, "calendarsTree");
		},
		
		validateCalendars: function () {
			var tmpArray = [];
			for (var i = 0; i < wdw_cardbookConfiguration.allCalendars.length; i++) {
				if (wdw_cardbookConfiguration.allCalendars[i][0]) {
					tmpArray.push(wdw_cardbookConfiguration.allCalendars[i][2]);
				}
			}
			cardbookPreferences.setStringPref("extensions.cardbook.calendarsNameList", tmpArray.join(','));
		},

		resetCalendarEntryTitle: function () {
			document.getElementById('calendarEntryTitleTextBox').value = cardbookRepository.strBundle.GetStringFromName("eventEntryTitleMessage");
		},

		validateEventEntryTitle: function () {
			if (document.getElementById('calendarEntryTitleTextBox').value == "") {
				cardbookPreferences.setStringPref("extensions.cardbook.eventEntryTitle", cardbookRepository.strBundle.GetStringFromName("eventEntryTitleMessage"));
			} else {
				// need to force it in case of reset
				cardbookPreferences.setStringPref("extensions.cardbook.eventEntryTitle", document.getElementById('calendarEntryTitleTextBox').value);
			}
				
		},

		//needed for linux
		addAcceptButton: function(e) {
			var buttonAccept = document.documentElement.getButton('accept');
			buttonAccept.hidden = false;
			buttonAccept.disabled = false;
		},

		getEmailAccountName: function(aEmailAccountId) {
			if (aEmailAccountId == "allMailAccounts") {
				return cardbookRepository.strBundle.GetStringFromName(aEmailAccountId);
			}
			var accounts = MailServices.accounts.accounts;
			var accountsLength = (typeof accounts.Count === 'undefined') ? accounts.length : accounts.Count();
			for (var i = 0; i < accountsLength; i++) {
				var account = accounts.queryElementAt ? accounts.queryElementAt(i, Components.interfaces.nsIMsgAccount) : accounts.GetElementAt(i).QueryInterface(Components.interfaces.nsIMsgAccount);
				if (!account.incomingServer) {
					continue;
				}
				var identitiesLength = (typeof account.identities.Count === 'undefined') ? account.identities.length : account.identities.Count();
				for (var j = 0; j < identitiesLength; j++) {
					var identity = account.identities.queryElementAt ? account.identities.queryElementAt(j, Components.interfaces.nsIMsgIdentity) : account.identities.GetElementAt(j).QueryInterface(Components.interfaces.nsIMsgIdentity);
					var mailAccountServer = account.incomingServer;
					if (mailAccountServer.type == "pop3" || mailAccountServer.type == "imap") {
						if (aEmailAccountId == identity.key) {
							return identity.email;
						}
					}
				}
			}
			return "";			
		},

		getABName: function(dirPrefId) {
			if (!cardbookPreferences.getBoolPref("extensions.cardbook.exclusive")) {
				var contactManager = MailServices.ab;
				var contacts = contactManager.directories;
				while ( contacts.hasMoreElements() ) {
					var contact = contacts.getNext().QueryInterface(Components.interfaces.nsIAbDirectory);
					if (contact.dirPrefId == dirPrefId) {
						return contact.dirName;
					}
				}
			}
			return cardbookUtils.getPrefNameFromPrefId(dirPrefId);
		},

		selectVCard: function() {
			var btnEdit = document.getElementById("renameVCardLabel");
			var myTree = document.getElementById("accountsVCardsTree");
			if (myTree.view.selection.getRangeCount() > 0) {
				btnEdit.disabled = false;
			} else {
				btnEdit.disabled = true;
			}
			document.getElementById("deleteVCardLabel").disabled = btnEdit.disabled;
		},

		loadVCards: function () {
			var result = [];
			result = cardbookPreferences.getAllVCards();
			var count = 0;
			for (var i = 0; i < result.length; i++) {
				var resultArray = result[i].split("::");
				var emailAccountName = wdw_cardbookConfiguration.getEmailAccountName(resultArray[1]);
				if (emailAccountName != "") {
					if (cardbookRepository.cardbookCards[resultArray[2]+"::"+resultArray[3]]) {
						var index = count++;
						var myFn = cardbookRepository.cardbookCards[resultArray[2]+"::"+resultArray[3]].fn;
						wdw_cardbookConfiguration.allVCards.push([(resultArray[0] == "true"), index.toString(), emailAccountName, resultArray[1], myFn, resultArray[2], resultArray[3], resultArray[4]]);
					}
				}
			}
		},
		
		displayVCards: function () {
			var accountsVCardsTreeView = {
				get rowCount() { return wdw_cardbookConfiguration.allVCards.length; },
				isContainer: function(idx) { return false },
				cycleHeader: function(idx) { return false },
				isEditable: function(idx, column) {
					if (column.id == "accountsVCardsEnabled") return true;
					else return false;
				},
				getCellText: function(idx, column) {
					if (column.id == "accountsVCardsEnabled") return wdw_cardbookConfiguration.allVCards[idx][0];
					else if (column.id == "accountsVCardsId") return wdw_cardbookConfiguration.allVCards[idx][1];
					else if (column.id == "accountsVCardsMailName") return wdw_cardbookConfiguration.allVCards[idx][2];
					else if (column.id == "accountsVCardsMailId") return wdw_cardbookConfiguration.allVCards[idx][3];
					else if (column.id == "accountsVCardsFn") return wdw_cardbookConfiguration.allVCards[idx][4];
					else if (column.id == "accountsVCardsAddressBookId") return wdw_cardbookConfiguration.allVCards[idx][5];
					else if (column.id == "accountsVCardsContactId") return wdw_cardbookConfiguration.allVCards[idx][6];
					else if (column.id == "accountsVCardsFileName") return wdw_cardbookConfiguration.allVCards[idx][7];
				},
				getCellValue: function(idx, column) {
					if (column.id == "accountsVCardsEnabled") return wdw_cardbookConfiguration.allVCards[idx][0];
				},
				setCellValue: function(idx, column) {
					if (column.id == "accountsVCardsEnabled") {
						wdw_cardbookConfiguration.allVCards[idx][0] = !wdw_cardbookConfiguration.allVCards[idx][0];
					}
				}
			}
			document.getElementById('accountsVCardsTree').view = accountsVCardsTreeView;
			wdw_cardbookConfiguration.selectVCard();
		},
		
		addVCard: function () {
			var myArgs = {emailAccountName: "", emailAccountId: "", fn: "", addressBookId: "", contactId: "", fileName: "",  typeAction: ""};
			var myWindow = window.openDialog("chrome://cardbook/content/configuration/wdw_cardbookConfigurationAddVcards.xul", "", cardbookRepository.modalWindowParams, myArgs);
			if (myArgs.typeAction == "SAVE") {
				wdw_cardbookConfiguration.allVCards.push([true, wdw_cardbookConfiguration.allVCards.length.toString(), myArgs.emailAccountName, myArgs.emailAccountId, myArgs.fn, myArgs.addressBookId, myArgs.contactId, myArgs.fileName]);
				wdw_cardbookConfiguration.sortTrees(null, "accountsVCardsTree");
			}
		},
		
		renameVCard: function () {
			var myTree = document.getElementById('accountsVCardsTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myEnabled = myTree.view.getCellText(myTree.currentIndex, {id: "accountsVCardsEnabled"});
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "accountsVCardsId"});
				var myMailName = myTree.view.getCellText(myTree.currentIndex, {id: "accountsVCardsMailName"});
				var myMailId = myTree.view.getCellText(myTree.currentIndex, {id: "accountsVCardsMailId"});
				var myFn = myTree.view.getCellText(myTree.currentIndex, {id: "accountsVCardsFn"});
				var myABDirPrefId = myTree.view.getCellText(myTree.currentIndex, {id: "accountsVCardsAddressBookId"});
				var myContactId = myTree.view.getCellText(myTree.currentIndex, {id: "accountsVCardsContactId"});
				var myFileName = myTree.view.getCellText(myTree.currentIndex, {id: "accountsVCardsFileName"});
				var myArgs = {emailAccountName: myMailName, emailAccountId: myMailId, fn: myFn, addressBookId: myABDirPrefId, contactId: myContactId, fileName: myFileName, typeAction: ""};
				var myWindow = window.openDialog("chrome://cardbook/content/configuration/wdw_cardbookConfigurationAddVcards.xul", "", cardbookRepository.modalWindowParams, myArgs);
				if (myArgs.typeAction == "SAVE") {
					var result = [];
					for (let i = 0; i < wdw_cardbookConfiguration.allVCards.length; i++) {
						if (myId === wdw_cardbookConfiguration.allVCards[i][1]) {
							result.push([myEnabled, myId, myArgs.emailAccountName, myArgs.emailAccountId, myArgs.fn, myArgs.addressBookId, myArgs.contactId, myArgs.fileName]);
						} else {
							result.push(wdw_cardbookConfiguration.allVCards[i]);
						}
					}
					wdw_cardbookConfiguration.allVCards = JSON.parse(JSON.stringify(result));
					wdw_cardbookConfiguration.sortTrees(null, "accountsVCardsTree");
				}
			}
		},
		
		deleteVCard: function () {
			var myTree = document.getElementById('accountsVCardsTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "accountsVCardsId"});
				var result = [];
				for (let i = 0; i < wdw_cardbookConfiguration.allVCards.length; i++) {
					if (myId !== wdw_cardbookConfiguration.allVCards[i][1]) {
						result.push(wdw_cardbookConfiguration.allVCards[i]);
					}
				}
				wdw_cardbookConfiguration.allVCards = JSON.parse(JSON.stringify(result));
				wdw_cardbookConfiguration.sortTrees(null, "accountsVCardsTree");
			}
		},
		
		validateVCards: function () {
			cardbookPreferences.delVCards();
			for (var i = 0; i < wdw_cardbookConfiguration.allVCards.length; i++) {
				cardbookPreferences.setVCard(i.toString(), wdw_cardbookConfiguration.allVCards[i][0].toString() + "::" + wdw_cardbookConfiguration.allVCards[i][3]
													+ "::" + wdw_cardbookConfiguration.allVCards[i][5] + "::" + wdw_cardbookConfiguration.allVCards[i][6] + "::" + wdw_cardbookConfiguration.allVCards[i][7]);
			}
		},

		selectRestriction: function() {
			var btnEdit = document.getElementById("renameRestrictionLabel");
			var myTree = document.getElementById("accountsRestrictionsTree");
			if (myTree.view.selection.getRangeCount() > 0) {
				btnEdit.disabled = false;
			} else {
				btnEdit.disabled = true;
			}
			document.getElementById("deleteRestrictionLabel").disabled = btnEdit.disabled;
		},

		loadRestrictions: function () {
			var result = [];
			result = cardbookPreferences.getAllRestrictions();
			var count = 0;
			for (var i = 0; i < result.length; i++) {
				var resultArray = result[i].split("::");
				var emailAccountName = wdw_cardbookConfiguration.getEmailAccountName(resultArray[2]);
				if (emailAccountName != "") {
					var ABName = wdw_cardbookConfiguration.getABName(resultArray[3]);
					if (ABName != "") {
						var index = count++;
						if (resultArray[4] && resultArray[4] != null && resultArray[4] !== undefined && resultArray[4] != "") {
							var categoryId = resultArray[3] + "::" + resultArray[4];
							var categoryName = resultArray[4];
						} else {
							var categoryId = "";
							var categoryName = "";
						}
						wdw_cardbookConfiguration.allRestrictions.push([(resultArray[0] == "true"), index.toString(), emailAccountName, resultArray[2],
																		ABName, resultArray[3], categoryName, categoryId, cardbookRepository.strBundle.GetStringFromName(resultArray[1] + "Label"), resultArray[1]]);
					}
				}
			}
		},
		
		displayRestrictions: function () {
			var accountsRestrictionsTreeView = {
				get rowCount() { return wdw_cardbookConfiguration.allRestrictions.length; },
				isContainer: function(idx) { return false },
				cycleHeader: function(idx) { return false },
				isEditable: function(idx, column) {
					if (column.id == "accountsRestrictionsEnabled") return true;
					else return false;
				},
				getCellText: function(idx, column) {
					if (column.id == "accountsRestrictionsEnabled") return wdw_cardbookConfiguration.allRestrictions[idx][0];
					else if (column.id == "accountsRestrictionsId") return wdw_cardbookConfiguration.allRestrictions[idx][1];
					else if (column.id == "accountsRestrictionsMailName") return wdw_cardbookConfiguration.allRestrictions[idx][2];
					else if (column.id == "accountsRestrictionsMailId") return wdw_cardbookConfiguration.allRestrictions[idx][3];
					else if (column.id == "accountsRestrictionsABName") return wdw_cardbookConfiguration.allRestrictions[idx][4];
					else if (column.id == "accountsRestrictionsDirPrefId") return wdw_cardbookConfiguration.allRestrictions[idx][5];
					else if (column.id == "accountsRestrictionsCatName") return wdw_cardbookConfiguration.allRestrictions[idx][6];
					else if (column.id == "accountsRestrictionsCatId") return wdw_cardbookConfiguration.allRestrictions[idx][7];
					else if (column.id == "accountsRestrictionsIncludeName") return wdw_cardbookConfiguration.allRestrictions[idx][8];
					else if (column.id == "accountsRestrictionsIncludeCode") return wdw_cardbookConfiguration.allRestrictions[idx][9];
				},
				getCellValue: function(idx, column) {
					if (column.id == "accountsRestrictionsEnabled") return wdw_cardbookConfiguration.allRestrictions[idx][0];
				},
				setCellValue: function(idx, column) {
					if (column.id == "accountsRestrictionsEnabled") {
						wdw_cardbookConfiguration.allRestrictions[idx][0] = !wdw_cardbookConfiguration.allRestrictions[idx][0];
					}
				}
			}
			document.getElementById('accountsRestrictionsTree').view = accountsRestrictionsTreeView;
			wdw_cardbookConfiguration.selectRestriction();
		},
		
		addRestriction: function () {
			var myArgs = {emailAccountId: "", emailAccountName: "", addressBookId: "", addressBookName: "", categoryName: "", includeName: "",  includeCode: "", typeAction: "", context: "Restriction"};
			var myWindow = window.openDialog("chrome://cardbook/content/configuration/wdw_cardbookConfigurationAddEmails.xul", "", cardbookRepository.modalWindowParams, myArgs);
			if (myArgs.typeAction == "SAVE") {
				wdw_cardbookConfiguration.allRestrictions.push([true, wdw_cardbookConfiguration.allRestrictions.length.toString(), myArgs.emailAccountName, myArgs.emailAccountId,
																myArgs.addressBookName, myArgs.addressBookId, myArgs.categoryName, myArgs.categoryId, myArgs.includeName, myArgs.includeCode]);
				wdw_cardbookConfiguration.sortTrees(null, "accountsRestrictionsTree");
			}
		},
		
		renameRestriction: function () {
			var myTree = document.getElementById('accountsRestrictionsTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myEnabled = myTree.view.getCellText(myTree.currentIndex, {id: "accountsRestrictionsEnabled"});
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "accountsRestrictionsId"});
				var myMailId = myTree.view.getCellText(myTree.currentIndex, {id: "accountsRestrictionsMailId"});
				var myMailName = myTree.view.getCellText(myTree.currentIndex, {id: "accountsRestrictionsMailName"});
				var myABName = myTree.view.getCellText(myTree.currentIndex, {id: "accountsRestrictionsABName"});
				var myABDirPrefId = myTree.view.getCellText(myTree.currentIndex, {id: "accountsRestrictionsDirPrefId"});
				var myCatName = myTree.view.getCellText(myTree.currentIndex, {id: "accountsRestrictionsCatName"});
				var myCatId = myTree.view.getCellText(myTree.currentIndex, {id: "accountsRestrictionsCatId"});
				var myIncludeName = myTree.view.getCellText(myTree.currentIndex, {id: "accountsRestrictionsIncludeName"});
				var myIncludeCode = myTree.view.getCellText(myTree.currentIndex, {id: "accountsRestrictionsIncludeCode"});
				var myArgs = {emailAccountId: myMailId, emailAccountName: myMailName, addressBookId: myABDirPrefId, addressBookName: myABName, categoryId: myCatId, categoryName: myCatName,
								includeName: myIncludeName, includeCode: myIncludeCode, typeAction: "", context: "Restriction"};
				var myWindow = window.openDialog("chrome://cardbook/content/configuration/wdw_cardbookConfigurationAddEmails.xul", "", cardbookRepository.modalWindowParams, myArgs);
				if (myArgs.typeAction == "SAVE") {
					var result = [];
					for (let i = 0; i < wdw_cardbookConfiguration.allRestrictions.length; i++) {
						if (myId === wdw_cardbookConfiguration.allRestrictions[i][1]) {
							result.push([myEnabled, myId, myArgs.emailAccountName, myArgs.emailAccountId, myArgs.addressBookName, myArgs.addressBookId, myArgs.categoryName, myArgs.categoryId,
										myArgs.includeName, myArgs.includeCode]);
						} else {
							result.push(wdw_cardbookConfiguration.allRestrictions[i]);
						}
					}
					wdw_cardbookConfiguration.allRestrictions = JSON.parse(JSON.stringify(result));
					wdw_cardbookConfiguration.sortTrees(null, "accountsRestrictionsTree");
				}
			}
		},
		
		deleteRestriction: function () {
			var myTree = document.getElementById('accountsRestrictionsTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "accountsRestrictionsId"});
				var result = [];
				for (let i = 0; i < wdw_cardbookConfiguration.allRestrictions.length; i++) {
					if (myId !== wdw_cardbookConfiguration.allRestrictions[i][1]) {
						result.push(wdw_cardbookConfiguration.allRestrictions[i]);
					}
				}
				wdw_cardbookConfiguration.allRestrictions = JSON.parse(JSON.stringify(result));
				wdw_cardbookConfiguration.sortTrees(null, "accountsRestrictionsTree");
			}
		},
		
		validateRestrictions: function () {
			cardbookPreferences.delRestrictions();
			for (var i = 0; i < wdw_cardbookConfiguration.allRestrictions.length; i++) {
				cardbookPreferences.setRestriction(i.toString(), wdw_cardbookConfiguration.allRestrictions[i][0].toString() + "::" + wdw_cardbookConfiguration.allRestrictions[i][9]
													+ "::" + wdw_cardbookConfiguration.allRestrictions[i][3] + "::" + wdw_cardbookConfiguration.allRestrictions[i][5] + "::" + wdw_cardbookConfiguration.allRestrictions[i][6]);
			}
		},

		selectType: function() {
			var btnEdit = document.getElementById("renameTypeLabel");
			var myTree = document.getElementById("typesTree");
			if (myTree.view.selection.getRangeCount() > 0) {
				btnEdit.disabled = false;
			} else {
				btnEdit.disabled = true;
			}
			document.getElementById("deleteTypeLabel").disabled = btnEdit.disabled;
		},

		loadTypes: function () {
			var ABTypes = [ 'CARDDAV' , 'GOOGLE', 'APPLE', 'YAHOO' ];
			for (var i in ABTypes) {
				var myABType = ABTypes[i];
				wdw_cardbookConfiguration.allTypes[myABType] = {};
				for (var j in cardbookRepository.multilineFields) {
					let myType = cardbookRepository.multilineFields[j];
					wdw_cardbookConfiguration.allTypes[myABType][myType] = cardbookTypes.getTypes(myABType, myType, false);
				}
			}
		},

		displayTypes: function () {
			var typesTreeView = {
				ABTypeField: document.getElementById('ABtypesCategoryRadiogroup').selectedItem.value,
				typeField: document.getElementById('typesCategoryRadiogroup').selectedItem.value,
				get rowCount() {
					if (wdw_cardbookConfiguration.allTypes[this.ABTypeField][this.typeField]) {
						return wdw_cardbookConfiguration.allTypes[this.ABTypeField][this.typeField].length;
					} else {
						return 0;
					}
				},
				isContainer: function(idx) { return false },
				cycleHeader: function(idx) { return false },
				isEditable: function(idx, column) { return false },
				getCellText: function(idx, column) {
					if (column.id == "typesLabel") return wdw_cardbookConfiguration.allTypes[this.ABTypeField][this.typeField][idx][0];
				}
			}
			document.getElementById('typesTree').view = typesTreeView;
			wdw_cardbookConfiguration.selectType();
		},

		addType: function () {
			var myABTypeField = document.getElementById('ABtypesCategoryRadiogroup').selectedItem.value;
			var myTypeField = document.getElementById('typesCategoryRadiogroup').selectedItem.value;
			var myValidationList = [];
			for (let i = 0; i < wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField].length; i++) {
				myValidationList.push(wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField][i][0]);
				myValidationList.push(wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField][i][1]);
			}
			var myArgs = {type: "", context: "AddType", typeAction: "", validationList: myValidationList};
			var myWindow = window.openDialog("chrome://cardbook/content/wdw_cardbookRenameField.xul", "", cardbookRepository.modalWindowParams, myArgs);
			if (myArgs.typeAction == "SAVE" && myArgs.type != "") {
				wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField].push([myArgs.type, myArgs.type]);
				wdw_cardbookConfiguration.sortTrees(null, "typesTree");
			}
		},
		
		renameType: function () {
			var myTree = document.getElementById('typesTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myABTypeField = document.getElementById('ABtypesCategoryRadiogroup').selectedItem.value;
				var myTypeField = document.getElementById('typesCategoryRadiogroup').selectedItem.value;
				var myValidationList = [];
				for (let i = 0; i < wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField].length; i++) {
					myValidationList.push(wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField][i][0]);
					myValidationList.push(wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField][i][1]);
				}
				var myValue = myTree.view.getCellText(myTree.currentIndex, {id: "typesLabel"});
				function filterOriginal(element) {
					return (element != myValue);
				}
				myValidationList = myValidationList.filter(filterOriginal);
				var myArgs = {type: myValue, context: "EditType", typeAction: "", validationList: myValidationList};
				var myWindow = window.openDialog("chrome://cardbook/content/wdw_cardbookRenameField.xul", "", cardbookRepository.modalWindowParams, myArgs);
				if (myArgs.typeAction == "SAVE" && myArgs.type != "") {
					var result = [];
					for (let i = 0; i < wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField].length; i++) {
						if (myValue === wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField][i][0]) {
							result.push([myArgs.type, wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField][i][1]]);
						} else {
							result.push(wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField][i]);
						}
					}
					wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField] = JSON.parse(JSON.stringify(result));
					wdw_cardbookConfiguration.sortTrees(null, "typesTree");
				}
			}
		},
		
		deleteType: function () {
			var myTree = document.getElementById('typesTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myABTypeField = document.getElementById('ABtypesCategoryRadiogroup').selectedItem.value;
				var myTypeField = document.getElementById('typesCategoryRadiogroup').selectedItem.value;
				var myValue = myTree.view.getCellText(myTree.currentIndex, {id: "typesLabel"});
				var result = [];
				for (let i = 0; i < wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField].length; i++) {
					if (myValue !== wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField][i][0]) {
						result.push(wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField][i]);
					}
				}
				wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField] = JSON.parse(JSON.stringify(result));
				wdw_cardbookConfiguration.sortTrees(null, "typesTree");
			}
		},
		
		resetType: function () {
			var myABTypeField = document.getElementById('ABtypesCategoryRadiogroup').selectedItem.value;
			var myTypeField = document.getElementById('typesCategoryRadiogroup').selectedItem.value;
			wdw_cardbookConfiguration.allTypes[myABTypeField][myTypeField] = cardbookTypes.getTypes(myABTypeField, myTypeField, true);
			wdw_cardbookConfiguration.sortTrees(null, "typesTree");
		},

		validateTypes: function () {
			Services.prefs.deleteBranch(cardbookPreferences.prefCardBookCustomTypes);
			var ABTypes = [ 'CARDDAV', 'GOOGLE', 'APPLE', 'YAHOO' ];
			for (var i in ABTypes) {
				var myABType = ABTypes[i];
				for (var j in cardbookRepository.multilineFields) {
					let myType = cardbookRepository.multilineFields[j];
					// searching for new or updated
					for (let k = 0; k < wdw_cardbookConfiguration.allTypes[myABType][myType].length; k++) {
						var isItANew = true;
						var myLabel = wdw_cardbookConfiguration.allTypes[myABType][myType][k][0];
						var myCode = wdw_cardbookConfiguration.allTypes[myABType][myType][k][1];
						for (let l = 0; l < cardbookRepository.cardbookCoreTypes[myABType][myType].length; l++) {
							var myCoreCodeType = cardbookRepository.cardbookCoreTypes[myABType][myType][l][0];
							if (myCode == myCoreCodeType) {
								if (myLabel != cardbookRepository.strBundle.GetStringFromName(myCoreCodeType)) {
									cardbookPreferences.setStringPref(cardbookPreferences.prefCardBookCustomTypes + myABType + "." + myType + "." + myCode + ".value", myLabel);
								}
								isItANew = false;
								break;
							}
						}
						if (isItANew) {
							cardbookPreferences.setStringPref(cardbookPreferences.prefCardBookCustomTypes + myABType + "." + myType + "." + myCode + ".value", myLabel);
						}
					}
					// searching for deleted
					for (let k = 0; k < cardbookRepository.cardbookCoreTypes[myABType][myType].length; k++) {
						var myCoreCodeType = cardbookRepository.cardbookCoreTypes[myABType][myType][k][0];
						var wasItDeleted = true;
						for (let l = 0; l < wdw_cardbookConfiguration.allTypes[myABType][myType].length; l++) {
							var myCode = wdw_cardbookConfiguration.allTypes[myABType][myType][l][1];
							if (myCode == myCoreCodeType) {
								wasItDeleted = false;
								break;
							}
						}
						if (wasItDeleted) {
							cardbookPreferences.setBoolPref(cardbookPreferences.prefCardBookCustomTypes + myABType + "." + myType + "." + myCoreCodeType + ".disabled", true);
						}
					}
				}
			}
		},

		selectEmailsCollection: function() {
			var btnEdit = document.getElementById("renameEmailsCollectionLabel");
			var myTree = document.getElementById("emailsCollectionTree");
			if (myTree.view.selection.getRangeCount() > 0) {
				btnEdit.disabled = false;
			} else {
				btnEdit.disabled = true;
			}
			document.getElementById("deleteEmailsCollectionLabel").disabled = btnEdit.disabled;
		},

		loadEmailsCollection: function () {
			var result = [];
			result = cardbookPreferences.getAllEmailsCollections();
			var count = 0;
			for (var i = 0; i < result.length; i++) {
				var resultArray = result[i].split("::");
				var emailAccountName = wdw_cardbookConfiguration.getEmailAccountName(resultArray[2]);
				if (emailAccountName != "") {
					var ABName = wdw_cardbookConfiguration.getABName(resultArray[3]);
					if (ABName != "") {
						var index = count++;
						if (resultArray[4] && resultArray[4] != null && resultArray[4] !== undefined && resultArray[4] != "") {
							var categoryId = resultArray[3] + "::" + resultArray[4];
							var categoryName = resultArray[4];
						} else {
							var categoryId = "";
							var categoryName = "";
						}
						wdw_cardbookConfiguration.allEmailsCollections.push([(resultArray[0] == "true"), index.toString(), emailAccountName, resultArray[2],
																		ABName, resultArray[3], categoryName, categoryId, cardbookRepository.strBundle.GetStringFromName(resultArray[1] + "Label"), resultArray[1]]);
					}
				}
			}
		},
		
		displayEmailsCollection: function () {
			var emailsCollectionTreeView = {
				get rowCount() { return wdw_cardbookConfiguration.allEmailsCollections.length; },
				isContainer: function(idx) { return false },
				cycleHeader: function(idx) { return false },
				isEditable: function(idx, column) {
					if (column.id == "emailsCollectionEnabled") return true;
					else return false;
				},
				getCellText: function(idx, column) {
					if (column.id == "emailsCollectionEnabled") return wdw_cardbookConfiguration.allEmailsCollections[idx][0];
					else if (column.id == "emailsCollectionId") return wdw_cardbookConfiguration.allEmailsCollections[idx][1];
					else if (column.id == "emailsCollectionMailName") return wdw_cardbookConfiguration.allEmailsCollections[idx][2];
					else if (column.id == "emailsCollectionMailId") return wdw_cardbookConfiguration.allEmailsCollections[idx][3];
					else if (column.id == "emailsCollectionABName") return wdw_cardbookConfiguration.allEmailsCollections[idx][4];
					else if (column.id == "emailsCollectionDirPrefId") return wdw_cardbookConfiguration.allEmailsCollections[idx][5];
					else if (column.id == "emailsCollectionCatName") return wdw_cardbookConfiguration.allEmailsCollections[idx][6];
					else if (column.id == "emailsCollectionCatId") return wdw_cardbookConfiguration.allEmailsCollections[idx][7];
					else if (column.id == "emailsCollectionIncludeName") return wdw_cardbookConfiguration.allEmailsCollections[idx][8];
					else if (column.id == "emailsCollectionIncludeCode") return wdw_cardbookConfiguration.allEmailsCollections[idx][9];
				},
				getCellValue: function(idx, column) {
					if (column.id == "emailsCollectionEnabled") return wdw_cardbookConfiguration.allEmailsCollections[idx][0];
				},
				setCellValue: function(idx, column) {
					if (column.id == "emailsCollectionEnabled") {
						wdw_cardbookConfiguration.allEmailsCollections[idx][0] = !wdw_cardbookConfiguration.allEmailsCollections[idx][0];
					}
				}
			}
			document.getElementById('emailsCollectionTree').view = emailsCollectionTreeView;
			wdw_cardbookConfiguration.selectEmailsCollection();
		},
		
		addEmailsCollection: function () {
			var myArgs = {emailAccountId: "", emailAccountName: "", addressBookId: "", addressBookName: "", categoryName: "", includeName: "",  includeCode: "", typeAction: "", context: "Collection"};
			var myWindow = window.openDialog("chrome://cardbook/content/configuration/wdw_cardbookConfigurationAddEmails.xul", "", cardbookRepository.modalWindowParams, myArgs);
			if (myArgs.typeAction == "SAVE") {
				wdw_cardbookConfiguration.allEmailsCollections.push([true, wdw_cardbookConfiguration.allEmailsCollections.length.toString(), myArgs.emailAccountName, myArgs.emailAccountId,
																myArgs.addressBookName, myArgs.addressBookId, myArgs.categoryName, myArgs.categoryId, myArgs.includeName, myArgs.includeCode]);
				wdw_cardbookConfiguration.sortTrees(null, "emailsCollectionTree");
			}
		},
		
		renameEmailsCollection: function () {
			var myTree = document.getElementById('emailsCollectionTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myEnabled = myTree.view.getCellText(myTree.currentIndex, {id: "emailsCollectionEnabled"});
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "emailsCollectionId"});
				var myMailId = myTree.view.getCellText(myTree.currentIndex, {id: "emailsCollectionMailId"});
				var myMailName = myTree.view.getCellText(myTree.currentIndex, {id: "emailsCollectionMailName"});
				var myABName = myTree.view.getCellText(myTree.currentIndex, {id: "emailsCollectionABName"});
				var myABDirPrefId = myTree.view.getCellText(myTree.currentIndex, {id: "emailsCollectionDirPrefId"});
				var myCatName = myTree.view.getCellText(myTree.currentIndex, {id: "emailsCollectionCatName"});
				var myCatId = myTree.view.getCellText(myTree.currentIndex, {id: "emailsCollectionCatId"});
				var myIncludeName = myTree.view.getCellText(myTree.currentIndex, {id: "emailsCollectionIncludeName"});
				var myIncludeCode = myTree.view.getCellText(myTree.currentIndex, {id: "emailsCollectionIncludeCode"});
				var myArgs = {emailAccountId: myMailId, emailAccountName: myMailName, addressBookId: myABDirPrefId, addressBookName: myABName, categoryId: myCatId, categoryName: myCatName,
								includeName: myIncludeName, includeCode: myIncludeCode, typeAction: "", context: "Collection"};
				var myWindow = window.openDialog("chrome://cardbook/content/configuration/wdw_cardbookConfigurationAddEmails.xul", "", cardbookRepository.modalWindowParams, myArgs);
				if (myArgs.typeAction == "SAVE") {
					var result = [];
					for (let i = 0; i < wdw_cardbookConfiguration.allEmailsCollections.length; i++) {
						if (myId === wdw_cardbookConfiguration.allEmailsCollections[i][1]) {
							result.push([myEnabled, myId, myArgs.emailAccountName, myArgs.emailAccountId, myArgs.addressBookName, myArgs.addressBookId, myArgs.categoryName, myArgs.categoryId,
										myArgs.includeName, myArgs.includeCode]);
						} else {
							result.push(wdw_cardbookConfiguration.allEmailsCollections[i]);
						}
					}
					wdw_cardbookConfiguration.allEmailsCollections = JSON.parse(JSON.stringify(result));
					wdw_cardbookConfiguration.sortTrees(null, "emailsCollectionTree");
				}
			}
		},
		
		deleteEmailsCollection: function () {
			var myTree = document.getElementById('emailsCollectionTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "emailsCollectionId"});
				var result = [];
				for (let i = 0; i < wdw_cardbookConfiguration.allEmailsCollections.length; i++) {
					if (myId !== wdw_cardbookConfiguration.allEmailsCollections[i][1]) {
						result.push(wdw_cardbookConfiguration.allEmailsCollections[i]);
					}
				}
				wdw_cardbookConfiguration.allEmailsCollections = JSON.parse(JSON.stringify(result));
				wdw_cardbookConfiguration.sortTrees(null, "emailsCollectionTree");
			}
		},
		
		validateEmailsCollection: function () {
			cardbookPreferences.delEmailsCollection();
			for (var i = 0; i < wdw_cardbookConfiguration.allEmailsCollections.length; i++) {
				cardbookPreferences.setEmailsCollection(i.toString(), wdw_cardbookConfiguration.allEmailsCollections[i][0].toString() + "::" + wdw_cardbookConfiguration.allEmailsCollections[i][9]
													+ "::" + wdw_cardbookConfiguration.allEmailsCollections[i][3] + "::" + wdw_cardbookConfiguration.allEmailsCollections[i][5] + "::" + wdw_cardbookConfiguration.allEmailsCollections[i][6]);
			}
		},
		
		loadURLPhonesPassword: function () {
			var myUser = cardbookPreferences.getStringPref("extensions.cardbook.URLPhoneUser");
			var myUrl = cardbookPreferences.getStringPref("extensions.cardbook.URLPhoneURL");
			document.getElementById('URLPhonePasswordTextBox').value = cardbookPasswordManager.getPassword(myUser, myUrl);
		},

		showPassword: function () {
			var passwordType = document.getElementById('URLPhonePasswordTextBox').type;
			if (passwordType != "password") {
				document.getElementById('URLPhonePasswordTextBox').type = "password";
			} else {
				document.getElementById('URLPhonePasswordTextBox').type = "";
			}
		},

		displayURLPhones: function () {
			if (document.getElementById('imppsCategoryRadiogroup').selectedItem.value == "impp") {
				document.getElementById('URLPhoneGroupbox').hidden = true;
			} else {
				document.getElementById('URLPhoneGroupbox').hidden = false;
				if (wdw_cardbookConfiguration.allIMPPs['tel'].length == 1 && wdw_cardbookConfiguration.allIMPPs['tel'][0][2] == "url") {
					document.getElementById('URLPhoneURLLabel').disabled = false;
					document.getElementById('URLPhoneURLTextBox').disabled = false;
					document.getElementById('URLPhoneUserLabel').disabled = false;
					document.getElementById('URLPhoneUserTextBox').disabled = false;
					document.getElementById('URLPhonePasswordLabel').disabled = false;
					document.getElementById('URLPhonePasswordTextBox').disabled = false;
					document.getElementById('URLPhoneBackgroundCheckBox').disabled = false;
				} else {
					document.getElementById('URLPhoneURLLabel').disabled = true;
					document.getElementById('URLPhoneURLTextBox').disabled = true;
					document.getElementById('URLPhoneUserLabel').disabled = true;
					document.getElementById('URLPhoneUserTextBox').disabled = true;
					document.getElementById('URLPhonePasswordLabel').disabled = true;
					document.getElementById('URLPhonePasswordTextBox').disabled = true;
					document.getElementById('URLPhoneBackgroundCheckBox').disabled = true;
				}
			}
			wdw_cardbookConfiguration.loadURLPhonesPassword();
		},
		
		saveURLPhonesPassword: function () {
			var myURL = document.getElementById('URLPhoneURLTextBox').value;
			var myUser = document.getElementById('URLPhoneUserTextBox').value;
			var myPassword = document.getElementById('URLPhonePasswordTextBox').value;
			if (myPassword != null && myPassword !== undefined && myPassword != "") {
				cardbookPasswordManager.rememberPassword(myUser, myURL, myPassword, true);
			}
		},

		selectIMPPsCategory: function () {
			wdw_cardbookConfiguration.selectIMPPs();
			wdw_cardbookConfiguration.sortTrees(null, 'IMPPsTree');
		},
		
		selectIMPPs: function() {
			var myTree = document.getElementById("IMPPsTree");
			var type = document.getElementById('imppsCategoryRadiogroup').selectedItem.value;
			var btnAdd = document.getElementById("addIMPPLabel");
			btnAdd.disabled = false;
			if (type == "tel" && wdw_cardbookConfiguration.allIMPPs['tel'].length == 1) {
				btnAdd.disabled = true;
			}
			var btnEdit = document.getElementById("renameIMPPLabel");
			if (myTree.view.selection.getRangeCount() > 0) {
				btnEdit.disabled = false;
			} else {
				btnEdit.disabled = true;
			}
			document.getElementById("deleteIMPPLabel").disabled = btnEdit.disabled;
			wdw_cardbookConfiguration.displayURLPhones();
		},

		loadIMPPs: function () {
			wdw_cardbookConfiguration.allIMPPs['impp'] = [];
			wdw_cardbookConfiguration.allIMPPs['impp'] = cardbookPreferences.getAllIMPPs();
			wdw_cardbookConfiguration.allIMPPs['tel'] = [];
			wdw_cardbookConfiguration.allIMPPs['tel'] = cardbookPreferences.getAllTels();
		},
		
		displayIMPPs: function () {
			var IMPPsTreeView = {
				typeField: document.getElementById('imppsCategoryRadiogroup').selectedItem.value,
				get rowCount() {
					if (wdw_cardbookConfiguration.allIMPPs[this.typeField]) {
						return wdw_cardbookConfiguration.allIMPPs[this.typeField].length;
					} else {
						return 0;
					}
				},
				isContainer: function(idx) { return false },
				cycleHeader: function(idx) { return false },
				isEditable: function(idx, column) { return false },
				getCellText: function(idx, column) {
					if (column.id == "IMPPCode") return wdw_cardbookConfiguration.allIMPPs[this.typeField][idx][0];
					else if (column.id == "IMPPLabel") return wdw_cardbookConfiguration.allIMPPs[this.typeField][idx][1];
					else if (column.id == "IMPPProtocol") return wdw_cardbookConfiguration.allIMPPs[this.typeField][idx][2];
					else if (column.id == "IMPPId") return wdw_cardbookConfiguration.allIMPPs[this.typeField][idx][3];
				}
			}
			document.getElementById('IMPPsTree').view = IMPPsTreeView;
			wdw_cardbookConfiguration.selectIMPPs();
		},

		addIMPP: function () {
			var type = document.getElementById('imppsCategoryRadiogroup').selectedItem.value;
			var myArgs = {code: "", label: "", protocol: "", typeAction: ""};
			var myWindow = window.openDialog("chrome://cardbook/content/configuration/wdw_cardbookConfigurationAddIMPP.xul", "", cardbookRepository.modalWindowParams, myArgs);
			if (myArgs.typeAction == "SAVE") {
				wdw_cardbookConfiguration.allIMPPs[type].push([myArgs.code, myArgs.label, myArgs.protocol, wdw_cardbookConfiguration.allIMPPs[type].length]);
				wdw_cardbookConfiguration.sortTrees(null, "IMPPsTree");
			}
		},
		
		renameIMPP: function () {
			var type = document.getElementById('imppsCategoryRadiogroup').selectedItem.value;
			var myTree = document.getElementById('IMPPsTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myCode = myTree.view.getCellText(myTree.currentIndex, {id: "IMPPCode"});
				var myLabel = myTree.view.getCellText(myTree.currentIndex, {id: "IMPPLabel"});
				var myProtocol = myTree.view.getCellText(myTree.currentIndex, {id: "IMPPProtocol"});
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "IMPPId"});
				var myArgs = {code: myCode, label: myLabel, protocol: myProtocol, typeAction: ""};
				var myWindow = window.openDialog("chrome://cardbook/content/configuration/wdw_cardbookConfigurationAddIMPP.xul", "", cardbookRepository.modalWindowParams, myArgs);
				if (myArgs.typeAction == "SAVE") {
					var result = [];
					for (let i = 0; i < wdw_cardbookConfiguration.allIMPPs[type].length; i++) {
						if (myId == wdw_cardbookConfiguration.allIMPPs[type][i][3]) {
							result.push([myArgs.code, myArgs.label, myArgs.protocol, myId]);
						} else {
							result.push(wdw_cardbookConfiguration.allIMPPs[type][i]);
						}
					}
					wdw_cardbookConfiguration.allIMPPs[type] = JSON.parse(JSON.stringify(result));
					wdw_cardbookConfiguration.sortTrees(null, "IMPPsTree");
				}
			}
		},
		
		deleteIMPP: function () {
			var type = document.getElementById('imppsCategoryRadiogroup').selectedItem.value;
			var myTree = document.getElementById('IMPPsTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "IMPPId"});
				var result = [];
				for (let i = 0; i < wdw_cardbookConfiguration.allIMPPs[type].length; i++) {
					if (myId != wdw_cardbookConfiguration.allIMPPs[type][i][3]) {
						result.push(wdw_cardbookConfiguration.allIMPPs[type][i]);
					}
				}
				wdw_cardbookConfiguration.allIMPPs[type] = JSON.parse(JSON.stringify(result));
				wdw_cardbookConfiguration.sortTrees(null, "IMPPsTree");
			}
		},

		validateIMPPs: function () {
			cardbookPreferences.delIMPPs();
			for (var i in wdw_cardbookConfiguration.allIMPPs['impp']) {
				cardbookPreferences.setIMPPs(i, wdw_cardbookConfiguration.allIMPPs['impp'][i][0] + ":" + wdw_cardbookConfiguration.allIMPPs['impp'][i][1] + ":" + wdw_cardbookConfiguration.allIMPPs['impp'][i][2]);
			}
			cardbookPreferences.delTels();
			for (var i in wdw_cardbookConfiguration.allIMPPs['tel']) {
				cardbookPreferences.setTels(i, wdw_cardbookConfiguration.allIMPPs['tel'][i][0] + ":" + wdw_cardbookConfiguration.allIMPPs['tel'][i][1] + ":" + wdw_cardbookConfiguration.allIMPPs['tel'][i][2]);
			}
		},

		selectCustomFields: function() {
			var btnEdit = document.getElementById("renameCustomFieldsLabel");
			var btnUp = document.getElementById("upCustomFieldsLabel");
			var btnDown = document.getElementById("downCustomFieldsLabel");
			var type = document.getElementById('customFieldsCategoryRadiogroup').selectedItem.value;
			var myTree = document.getElementById("customFieldsTree");
			if (myTree.view.selection.getRangeCount() > 0) {
				btnEdit.disabled = false;
				if (wdw_cardbookConfiguration.allCustomFields[type].length > 1) {
					if (myTree.currentIndex == 0) {
						btnUp.disabled = true;
					} else {
						btnUp.disabled = false;
					}
					if (myTree.currentIndex == wdw_cardbookConfiguration.allCustomFields[type].length-1) {
						btnDown.disabled = true;
					} else {
						btnDown.disabled = false;
					}
				} else {
					btnUp.disabled = true;
					btnDown.disabled = true;
				}
			} else {
				btnEdit.disabled = true;
				btnUp.disabled = true;
				btnDown.disabled = true;
			}
			document.getElementById("deleteCustomFieldsLabel").disabled = btnEdit.disabled;
		},

		loadCustomFields: function () {
			wdw_cardbookConfiguration.allCustomFields = cardbookPreferences.getAllCustomFields();
		},

		displayCustomFields: function () {
			var customFieldsTreeView = {
				typeField: document.getElementById('customFieldsCategoryRadiogroup').selectedItem.value,
				get rowCount() {
					if (wdw_cardbookConfiguration.allCustomFields[this.typeField]) {
						return wdw_cardbookConfiguration.allCustomFields[this.typeField].length;
					} else {
						return 0;
					}
				},
				isContainer: function(idx) { return false },
				cycleHeader: function(idx) { return false },
				isEditable: function(idx, column) { return false },
				getCellText: function(idx, column) {
					if (column.id == "customFieldsCode") return wdw_cardbookConfiguration.allCustomFields[this.typeField][idx][0];
					else if (column.id == "customFieldsLabel") return wdw_cardbookConfiguration.allCustomFields[this.typeField][idx][1];
					else if (column.id == "customFieldsRank") return wdw_cardbookConfiguration.allCustomFields[this.typeField][idx][2];
				}
			}
			document.getElementById('customFieldsTree').view = customFieldsTreeView;
			wdw_cardbookConfiguration.selectCustomFields();
		},

		upCustomFields: function () {
			var type = document.getElementById('customFieldsCategoryRadiogroup').selectedItem.value;
			var myTree = document.getElementById('customFieldsTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "customFieldsRank"})*1;
				var temp = [wdw_cardbookConfiguration.allCustomFields[type][myId-1][0], wdw_cardbookConfiguration.allCustomFields[type][myId-1][1], parseInt(myId)];
				wdw_cardbookConfiguration.allCustomFields[type][myId-1] = [wdw_cardbookConfiguration.allCustomFields[type][myId][0], wdw_cardbookConfiguration.allCustomFields[type][myId][1], parseInt(myId-1)];
				wdw_cardbookConfiguration.allCustomFields[type][myId] = temp;
				wdw_cardbookConfiguration.sortTrees(null, "customFieldsTree");
			}
		},

		downCustomFields: function () {
			var type = document.getElementById('customFieldsCategoryRadiogroup').selectedItem.value;
			var myTree = document.getElementById('customFieldsTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "customFieldsRank"})*1;
				var temp = [wdw_cardbookConfiguration.allCustomFields[type][myId+1][0], wdw_cardbookConfiguration.allCustomFields[type][myId+1][1], parseInt(myId)];
				wdw_cardbookConfiguration.allCustomFields[type][myId+1] = [wdw_cardbookConfiguration.allCustomFields[type][myId][0], wdw_cardbookConfiguration.allCustomFields[type][myId][1], parseInt(myId+1)];
				wdw_cardbookConfiguration.allCustomFields[type][myId] = temp;
				wdw_cardbookConfiguration.sortTrees(null, "customFieldsTree");
			}
		},

		addCustomFields: function () {
			var type = document.getElementById('customFieldsCategoryRadiogroup').selectedItem.value;
			var myValidationList = wdw_cardbookConfiguration.getAllCustomsFields();
			var myArgs = {code: "", label: "", typeAction: "", validationList: myValidationList};
			var myWindow = window.openDialog("chrome://cardbook/content/configuration/wdw_cardbookConfigurationAddCustomField.xul", "", cardbookRepository.modalWindowParams, myArgs);
			if (myArgs.typeAction == "SAVE") {
				var result = [];
				var already = false;
				for (let i = 0; i < wdw_cardbookConfiguration.allCustomFields[type].length; i++) {
					if (myArgs.code.toLowerCase() === wdw_cardbookConfiguration.allCustomFields[type][i][0].toLowerCase()) {
						result.push([myArgs.code, myArgs.label, i]);
						already = true;
					} else {
						result.push([wdw_cardbookConfiguration.allCustomFields[type][i][0], wdw_cardbookConfiguration.allCustomFields[type][i][1], i]);
					}
				}
				if (!already) {
					result.push([myArgs.code, myArgs.label, wdw_cardbookConfiguration.allCustomFields[type].length]);
				}
				wdw_cardbookConfiguration.allCustomFields[type] = JSON.parse(JSON.stringify(result));
				wdw_cardbookConfiguration.sortTrees(null, "customFieldsTree");
			}
		},

		renameCustomFields: function () {
			var type = document.getElementById('customFieldsCategoryRadiogroup').selectedItem.value;
			var myTree = document.getElementById('customFieldsTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myCode = myTree.view.getCellText(myTree.currentIndex, {id: "customFieldsCode"});
				var myLabel = myTree.view.getCellText(myTree.currentIndex, {id: "customFieldsLabel"});
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "customFieldsRank"});
				var myValidationList = wdw_cardbookConfiguration.getAllCustomsFields();
				function filterOriginal(element) {
					return (element != myCode);
				}
				myValidationList = myValidationList.filter(filterOriginal);
				var myArgs = {code: myCode, label: myLabel, typeAction: "", validationList: myValidationList};
				var myWindow = window.openDialog("chrome://cardbook/content/configuration/wdw_cardbookConfigurationAddCustomField.xul", "", cardbookRepository.modalWindowParams, myArgs);
				if (myArgs.typeAction == "SAVE") {
					var result = [];
					var already = false;
					for (let i = 0; i < wdw_cardbookConfiguration.allCustomFields[type].length; i++) {
						if (myArgs.code.toLowerCase() === wdw_cardbookConfiguration.allCustomFields[type][i][0].toLowerCase()) {
							result.push([myArgs.code, myArgs.label, i]);
							already = true;
						} else {
							result.push([wdw_cardbookConfiguration.allCustomFields[type][i][0], wdw_cardbookConfiguration.allCustomFields[type][i][1], i]);
						}
					}
					if (!already) {
						result = [];
						for (let i = 0; i < wdw_cardbookConfiguration.allCustomFields[type].length; i++) {
							if (myId == wdw_cardbookConfiguration.allCustomFields[type][i][2]) {
								result.push([myArgs.code, myArgs.label, i]);
							} else {
								result.push([wdw_cardbookConfiguration.allCustomFields[type][i][0], wdw_cardbookConfiguration.allCustomFields[type][i][1], i]);
							}
						}
					}
					wdw_cardbookConfiguration.allCustomFields[type] = JSON.parse(JSON.stringify(result));
					wdw_cardbookConfiguration.sortTrees(null, "customFieldsTree");
				}
			}
		},

		deleteCustomFields: function () {
			var type = document.getElementById('customFieldsCategoryRadiogroup').selectedItem.value;
			var myTree = document.getElementById('customFieldsTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "customFieldsRank"});
				var result = [];
				var myCount = 0;
				for (let i = 0; i < wdw_cardbookConfiguration.allCustomFields[type].length; i++) {
					if (myId != wdw_cardbookConfiguration.allCustomFields[type][i][2]) {
						result.push([wdw_cardbookConfiguration.allCustomFields[type][i][0], wdw_cardbookConfiguration.allCustomFields[type][i][1], myCount]);
						myCount++;
					}
				}
				wdw_cardbookConfiguration.allCustomFields[type] = JSON.parse(JSON.stringify(result));
				wdw_cardbookConfiguration.sortTrees(null, "customFieldsTree");
			}
		},

		validateCustomFields: function () {
			cardbookPreferences.delCustomFields();
			for (var i in wdw_cardbookConfiguration.allCustomFields) {
				for (var j = 0; j < wdw_cardbookConfiguration.allCustomFields[i].length; j++) {
					cardbookPreferences.setCustomFields(i, wdw_cardbookConfiguration.allCustomFields[i][j][2], wdw_cardbookConfiguration.allCustomFields[i][j][0] + ":" + wdw_cardbookConfiguration.allCustomFields[i][j][1]);
				}
			}
		},

		getAllCustomsFields: function () {
			var allcustomFieldNames = [];
			for (var i in wdw_cardbookConfiguration.allCustomFields) {
				for (var j = 0; j < wdw_cardbookConfiguration.allCustomFields[i].length; j++) {
					allcustomFieldNames.push(wdw_cardbookConfiguration.allCustomFields[i][j][0]);
				}
			}
			var customLists = ['kindCustom', 'memberCustom'];
			for (var i in customLists) {
				var nameValue = document.getElementById(customLists[i] + 'TextBox').value;
				allcustomFieldNames.push(nameValue);
			}
			return allcustomFieldNames;
		},

		validateCustomValues: function () {
			var customLists = ['kindCustom', 'memberCustom'];
			var returnFlag = true;
			for (var i in customLists) {
				var myValue = document.getElementById(customLists[i] + 'TextBox').value;
				var myValidationListOrig = wdw_cardbookConfiguration.getAllCustomsFields();
				var myValidationList = cardbookRepository.arrayUnique(myValidationListOrig);
				if (myValidationList.length != myValidationListOrig.length) {
					cardbookNotifications.setNotification("errorListNotifications", "customFieldsErrorUNIQUE");
					returnFlag = false;
				} else if (myValue.toUpperCase() !== myValue) {
					cardbookNotifications.setNotification("errorListNotifications", "customFieldsErrorUPPERCASE", [myValue]);
					returnFlag = false;
				} else if (!(myValue.toUpperCase().startsWith("X-"))) {
					cardbookNotifications.setNotification("errorListNotifications", "customFieldsErrorX", [myValue]);
					returnFlag = false;
				} else if (cardbookRepository.notAllowedCustoms.indexOf(myValue.toUpperCase()) != -1) {
					cardbookNotifications.setNotification("errorListNotifications", "customFieldsErrorFIELD", [myValue]);
					returnFlag = false;
				} else if (myValue.includes(":") || myValue.includes(",") || myValue.includes(";") || myValue.includes(".")) {
					cardbookNotifications.setNotification("errorListNotifications", "customFieldsErrorCHAR", [myValue]);
					returnFlag = false;
				}
			}
			if (returnFlag) {
				cardbookNotifications.setNotification("errorListNotifications", "OK");
			}
			return returnFlag;
		},

		selectOrg: function() {
			var btnEdit = document.getElementById("renameOrgLabel");
			var btnUp = document.getElementById("upOrgLabel");
			var btnDown = document.getElementById("downOrgLabel");
			var myTree = document.getElementById("orgTree");
			if (myTree.view.selection.getRangeCount() > 0) {
				btnEdit.disabled = false;
				if (wdw_cardbookConfiguration.allOrg.length > 1) {
					if (myTree.currentIndex == 0) {
						btnUp.disabled = true;
					} else {
						btnUp.disabled = false;
					}
					if (myTree.currentIndex == wdw_cardbookConfiguration.allOrg.length-1) {
						btnDown.disabled = true;
					} else {
						btnDown.disabled = false;
					}
				} else {
					btnUp.disabled = true;
					btnDown.disabled = true;
				}
			} else {
				btnEdit.disabled = true;
				btnUp.disabled = true;
				btnDown.disabled = true;
			}
			document.getElementById("deleteOrgLabel").disabled = btnEdit.disabled;
		},

		loadOrg: function () {
			var orgStructure = cardbookPreferences.getStringPref("extensions.cardbook.orgStructure");
			if (orgStructure != "") {
				var tmpArray = cardbookUtils.unescapeArray(cardbookUtils.escapeString(orgStructure).split(";"));
				for (let i = 0; i < tmpArray.length; i++) {
					wdw_cardbookConfiguration.allOrg.push([tmpArray[i], i]);
				}
			} else {
				wdw_cardbookConfiguration.allOrg = [];
			}
		},
		
		displayOrg: function () {
			var orgTreeView = {
				get rowCount() { return wdw_cardbookConfiguration.allOrg.length; },
				isContainer: function(idx) { return false },
				cycleHeader: function(idx) { return false },
				isEditable: function(idx, column) { return false },
				getCellText: function(idx, column) {
					if (column.id == "orgLabel") return wdw_cardbookConfiguration.allOrg[idx][0];
					else if (column.id == "orgRank") return wdw_cardbookConfiguration.allOrg[idx][1];
				}
			}
			document.getElementById('orgTree').view = orgTreeView;
			wdw_cardbookConfiguration.selectOrg();
		},
		
		upOrg: function () {
			var myTree = document.getElementById('orgTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "orgRank"})*1;
				var temp = [wdw_cardbookConfiguration.allOrg[myId-1][0], parseInt(myId)];
				wdw_cardbookConfiguration.allOrg[myId-1] = [wdw_cardbookConfiguration.allOrg[myId][0], parseInt(myId-1)];
				wdw_cardbookConfiguration.allOrg[myId] = temp;
				wdw_cardbookConfiguration.sortTrees(null, "orgTree");
			}
		},

		downOrg: function () {
			var myTree = document.getElementById('orgTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "orgRank"})*1;
				var temp = [wdw_cardbookConfiguration.allOrg[myId+1][0], parseInt(myId)];
				wdw_cardbookConfiguration.allOrg[myId+1] = [wdw_cardbookConfiguration.allOrg[myId][0], parseInt(myId+1)];
				wdw_cardbookConfiguration.allOrg[myId] = temp;
				wdw_cardbookConfiguration.sortTrees(null, "orgTree");
			}
		},

		addOrg: function () {
			var myValidationList = JSON.parse(JSON.stringify(wdw_cardbookConfiguration.allOrg));
			var myArgs = {type: "", context: "Org", typeAction: "", validationList: myValidationList};
			var myWindow = window.openDialog("chrome://cardbook/content/wdw_cardbookRenameField.xul", "", cardbookRepository.modalWindowParams, myArgs);
			if (myArgs.typeAction == "SAVE") {
				var result = [];
				var already = false;
				for (let i = 0; i < wdw_cardbookConfiguration.allOrg.length; i++) {
					if (myArgs.type.toLowerCase() === wdw_cardbookConfiguration.allOrg[i][0].toLowerCase()) {
						result.push([myArgs.type, i]);
						already = true;
					} else {
						result.push([wdw_cardbookConfiguration.allOrg[i][0], i]);
					}
				}
				if (!already) {
					result.push([myArgs.type, wdw_cardbookConfiguration.allOrg.length]);
				}
				wdw_cardbookConfiguration.allOrg = JSON.parse(JSON.stringify(result));
				wdw_cardbookConfiguration.sortTrees(null, "orgTree");
			}
		},
		
		renameOrg: function () {
			var myTree = document.getElementById('orgTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myLabel = myTree.view.getCellText(myTree.currentIndex, {id: "orgLabel"});
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "orgRank"});
				var myValidationList = JSON.parse(JSON.stringify(wdw_cardbookConfiguration.allOrg));
				function filterOriginal(element) {
					return (element != myLabel);
				}
				myValidationList = myValidationList.filter(filterOriginal);
		 		var myArgs = {type: myLabel, context: "Org", typeAction: "", validationList: myValidationList};
		 		var myWindow = window.openDialog("chrome://cardbook/content/wdw_cardbookRenameField.xul", "", cardbookRepository.modalWindowParams, myArgs);
		 		if (myArgs.typeAction == "SAVE" && myArgs.type != "") {
					var result = [];
					var already = false;
					for (let i = 0; i < wdw_cardbookConfiguration.allOrg.length; i++) {
						if (myArgs.type.toLowerCase() === wdw_cardbookConfiguration.allOrg[i][0].toLowerCase()) {
							result.push([myArgs.type, i]);
							already = true;
						} else {
							result.push([wdw_cardbookConfiguration.allOrg[i][0], i]);
						}
					}
					if (!already) {
						result = [];
						for (let i = 0; i < wdw_cardbookConfiguration.allOrg.length; i++) {
							if (myId == wdw_cardbookConfiguration.allOrg[i][1]) {
								result.push([myArgs.type, i]);
							} else {
								result.push([wdw_cardbookConfiguration.allOrg[i][0], i]);
							}
						}
					}
					wdw_cardbookConfiguration.allOrg = JSON.parse(JSON.stringify(result));
					wdw_cardbookConfiguration.sortTrees(null, "orgTree");
				}
			}
		},
		
		deleteOrg: function () {
			var myTree = document.getElementById('orgTree');
			if (myTree.currentIndex == -1) {
				return;
			} else {
				var myId = myTree.view.getCellText(myTree.currentIndex, {id: "orgRank"});
				var result = [];
				var myCount = 0;
				for (let i = 0; i < wdw_cardbookConfiguration.allOrg.length; i++) {
					if (myId != wdw_cardbookConfiguration.allOrg[i][1]) {
						result.push([wdw_cardbookConfiguration.allOrg[i][0], myCount]);
						myCount++;
					}
				}
				wdw_cardbookConfiguration.allOrg = JSON.parse(JSON.stringify(result));
				wdw_cardbookConfiguration.sortTrees(null, "orgTree");
			}
		},
		
		validateOrg: function () {
			var tmpArray = [];
			for (var i = 0; i < wdw_cardbookConfiguration.allOrg.length; i++) {
				tmpArray.push(cardbookUtils.escapeStringSemiColon(wdw_cardbookConfiguration.allOrg[i][0]));
			}
			cardbookPreferences.setStringPref("extensions.cardbook.orgStructure", cardbookUtils.unescapeStringSemiColon(tmpArray.join(";")));
		},

		resetList: function () {
			document.getElementById('kindCustomTextBox').value = cardbookRepository.defaultKindCustom;
			document.getElementById('memberCustomTextBox').value = cardbookRepository.defaultMemberCustom;
			// should also change preferences (not automatically saved)
			document.getElementById('extensions.cardbook.kindCustom').value = cardbookRepository.defaultKindCustom;
			document.getElementById('extensions.cardbook.memberCustom').value = cardbookRepository.defaultMemberCustom;
			wdw_cardbookConfiguration.validateCustomValues();
		},

		// who use this ?
		// loadPreferenceValue: function () {
		// 	var usePreferenceValue = cardbookPreferences.getBoolPref("extensions.cardbook.usePreferenceValue");
		// 	if (!(usePreferenceValue)) {
		// 		document.getElementById('preferenceValueLabel').disabled = true;
		// 		document.getElementById('preferenceValueTextbox').disabled = true;
		// 	}
		// },

		loadDateDisplayedFormat: function () {
			var labelLong = cardbookRepository.strBundle.GetStringFromName("dateDisplayedFormatLong");
			var labelShort = cardbookRepository.strBundle.GetStringFromName("dateDisplayedFormatShort");
			var myDate = new Date();
			var myDateString = cardbookDates.convertDateToDateString(myDate, "4.0");
			var myDateFormattedLong = cardbookDates.getFormattedDateForDateString(myDateString, "4.0", "0");
			var myDateFormattedShort = cardbookDates.getFormattedDateForDateString(myDateString, "4.0", "1");
			document.getElementById('dateDisplayedFormatLong').setAttribute("label", labelLong.replace("%1", myDateFormattedLong));
			document.getElementById('dateDisplayedFormatShort').setAttribute("label", labelShort.replace("%1", myDateFormattedShort));
		},

		loadInitialSyncDelay: function () {
			var initialSync = cardbookPreferences.getBoolPref("extensions.cardbook.initialSync");
			if (!(initialSync)) {
				document.getElementById('initialSyncDelay').disabled = true;
				document.getElementById('initialSyncDelayTextBox').disabled = true;
			}
		},

		validateStatusInformationLineNumber: function () {
			if (document.getElementById('statusInformationLineNumberTextBox').value < 10) {
				document.getElementById('statusInformationLineNumberTextBox').value = 10;
			}
			while (cardbookRepository.statusInformation.length > document.getElementById('statusInformationLineNumberTextBox').value) {
				cardbookRepository.statusInformation.splice(0,1);
			}
		},

		// who use this ?
		// showPreferenceValue: function () {
		// 	if (document.getElementById('usePreferenceValueCheckBox').checked) {
		// 		document.getElementById('preferenceValueLabel').disabled = false;
		// 		document.getElementById('preferenceValueTextbox').disabled = false;
		// 	} else {
		// 		document.getElementById('preferenceValueLabel').disabled = true;
		// 		document.getElementById('preferenceValueTextbox').disabled = true;
		// 	}
		// },

		showInitialSyncDelay: function () {
			if (document.getElementById('initialSyncCheckBox').checked) {
				document.getElementById('initialSyncDelay').disabled = false;
				document.getElementById('initialSyncDelayTextBox').disabled = false;
			} else {
				document.getElementById('initialSyncDelay').disabled = true;
				document.getElementById('initialSyncDelayTextBox').disabled = true;
			}
		},

		loadCountries: function () {
			var countryList = document.getElementById('defaultRegionMenulist');
			var countryPopup = document.getElementById('defaultRegionMenupopup');
			var country = cardbookPreferences.getStringPref("extensions.cardbook.defaultRegion");
			cardbookElementTools.loadCountries(countryPopup, countryList, country, true, true);
		},

		validateDisplaySettings: function () {
			cardbookRepository.showNameAs = document.getElementById('showNameAsRadiogroup').selectedItem.value
			cardbookRepository.dateDisplayedFormat = document.getElementById('dateDisplayedFormatMenulist').selectedItem.value;
		},

		load: function () {
			wdw_cardbookConfiguration.loadTitle();
			wdw_cardbookConfiguration.addAcceptButton();
			wdw_cardbookConfiguration.loadIMPPs();
			wdw_cardbookConfiguration.sortTrees(null, "IMPPsTree");
			wdw_cardbookConfiguration.loadCustomFields();
			wdw_cardbookConfiguration.sortTrees(null, "customFieldsTree");
			// who use this ?
			// wdw_cardbookConfiguration.loadPref();
			wdw_cardbookConfiguration.loadOrg();
			wdw_cardbookConfiguration.sortTrees(null, "orgTree");
			// who use this ?
			// wdw_cardbookConfiguration.loadPreferenceValue();
			wdw_cardbookConfiguration.loadCountries();
			wdw_cardbookConfiguration.loadDateDisplayedFormat();
			wdw_cardbookConfiguration.loadDiscoveryAccounts();
			wdw_cardbookConfiguration.sortTrees(null, "discoveryAccountsTree");
			wdw_cardbookConfiguration.loadAddressbooks();
			wdw_cardbookConfiguration.sortTrees(null, "addressbooksTree");
			AddonManager.getAddonByID(cardbookRepository.LIGHTNING_ID, wdw_cardbookConfiguration.loadCalendars);
			wdw_cardbookConfiguration.loadInitialSyncDelay();
			wdw_cardbookConfiguration.loadVCards();
			wdw_cardbookConfiguration.sortTrees(null, "accountsVCardsTree");
			wdw_cardbookConfiguration.loadRestrictions();
			wdw_cardbookConfiguration.sortTrees(null, "accountsRestrictionsTree");
			wdw_cardbookConfiguration.loadTypes();
			wdw_cardbookConfiguration.sortTrees(null, "typesTree");
			wdw_cardbookConfiguration.loadEmailsCollection();
			wdw_cardbookConfiguration.sortTrees(null, "emailsCollectionTree");
			wdw_cardbookConfiguration.loadPrefEmailPref();
			wdw_cardbookConfiguration.loadEncryptionPref();
			wdw_cardbookConfiguration.loadAdrFormula();
			wdw_cardbookConfiguration.remindViaPopup();
			wdw_cardbookConfiguration.cardbookAutoComplete();
			wdw_cardbookConfiguration.loadAutocompleteRestrictSearchFields();
			wdw_cardbookConfiguration.loadEventEntryTitle();
			wdw_cardbookConfiguration.showTab();
		},
		
		accept: function () {
			wdw_cardbookConfiguration.validateStatusInformationLineNumber();
			wdw_cardbookConfiguration.validateIMPPs();
			wdw_cardbookConfiguration.validateOrg();
			wdw_cardbookConfiguration.validateVCards();
			wdw_cardbookConfiguration.validateRestrictions();
			wdw_cardbookConfiguration.validateTypes();
			wdw_cardbookConfiguration.validateEmailsCollection();
			wdw_cardbookConfiguration.validatePrefEmailPref();
			wdw_cardbookConfiguration.validateEncryptionPref();
			wdw_cardbookConfiguration.saveURLPhonesPassword();
			wdw_cardbookConfiguration.validateEventEntryTitle();
			wdw_cardbookConfiguration.validateAdrFormula();
			wdw_cardbookConfiguration.validateDiscoveryAccounts();
			wdw_cardbookConfiguration.validateAddressbooks();
			wdw_cardbookConfiguration.validateCalendars();
			wdw_cardbookConfiguration.validateAutocompleteRestrictSearchFields();
			wdw_cardbookConfiguration.validateDisplaySettings();
			if (!(wdw_cardbookConfiguration.validateCustomValues())) {
				// don't work
				// return false;
				throw "CardBook validation error";
			}
			wdw_cardbookConfiguration.validateCustomFields();
			cardbookUtils.notifyObservers("preferencesChanged");
		},
		

		cancel: function () {
			close();
		}
	};
};
