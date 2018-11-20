if ("undefined" == typeof(cardBookWindowPrefObserver)) {
	try {
		ChromeUtils.import("resource://gre/modules/Services.jsm");
	}
	catch(e) {
		Components.utils.import("resource://gre/modules/Services.jsm");
	}

	var cardBookWindowPrefObserver = {
		register: function() {
			cardBookPrefObserverRepository.registerAll(this);
		},
		
		unregister: function() {
			cardBookPrefObserverRepository.unregisterAll(this);
		},
		
		observe: function(aSubject, aTopic, aData) {
			switch (aData) {
				case "panesView":
					ovl_cardbookLayout.orientPanes();
					break;
				case "viewABPane":
				case "viewABContact":
					ovl_cardbookLayout.resizePanes();
					break;
				case "mailPopularityTabView":
				case "technicalTabView":
				case "vcardTabView":
					wdw_cardbook.showCorrectTabs();
					break;
			}
		}
	};
};

if ("undefined" == typeof(cardBookWindowObserver)) {
	try {
		ChromeUtils.import("resource://gre/modules/Services.jsm");
	}
	catch(e) {
		Components.utils.import("resource://gre/modules/Services.jsm");
	}

	var cardBookWindowObserver = {
		register: function() {
			cardBookObserverRepository.registerAll(this);
		},
		
		unregister: function() {
			cardBookObserverRepository.unregisterAll(this);
		},
		
		observe: function(aSubject, aTopic, aData) {
			switch (aTopic) {
				case "cardbook.accountsLoaded":
					wdw_cardbook.loadFirstWindow();
					break;
				case "cardbook.catAddedIndirect":
					break;
				case "cardbook.syncRunning":
						wdw_cardbook.refreshWindow(aData);
					break;
				case "cardbook.cardRemovedDirect":
					wdw_cardbook.clearCard();
				case "cardbook.cardAddedIndirect":
				case "cardbook.cardRemovedIndirect":
				case "cardbook.cardModifiedIndirect":
				case "cardbook.cardPasted":
				case "cardbook.cardDragged":
				case "cardbook.cardImportedFromFile":
					wdw_cardbook.refreshWindow();
					break;
				case "cardbook.preferencesChanged":
					cardbookRepository.loadCustoms();
					wdw_cardbook.loadCssRules();
					var myColumns = cardbookUtils.getColumnsState().split(',');
					wdw_cardbook.addTreeColumns();
					cardbookUtils.setColumnsState(myColumns);
					wdw_cardbook.refreshWindow();
					break;
				case "cardbook.ABAddedDirect":
				case "cardbook.ABRemovedDirect":
				case "cardbook.catRemovedDirect":
					wdw_cardbook.clearCard();
				case "cardbook.catAddedDirect":
				case "cardbook.catRemovedIndirect":
				case "cardbook.catModifiedIndirect":
				case "cardbook.catModifiedDirect":
				case "cardbook.ABModifiedDirect":
				case "cardbook.cardAddedDirect":
				case "cardbook.cardModifiedDirect":
				case "cardbook.complexSearchLoaded":
					wdw_cardbook.loadCssRules();
					wdw_cardbook.refreshWindow(aData);
					break;
			}
		}
	};

	var cardBookWindowMutationObserver = {
		register: function() {
			var observer = new MutationObserver(function handleMutations(mutations) {
				if (cardbookRepository.cardbookReorderMode == "NOREORDER") {
					cardbookUtils.saveColumnsState();
				}
			});
			observer.observe(document.getElementById("cardsTreecols"), {
				attributes: true,
				subtree: true,
				attributeFilter: ["hidden", "ordinal", "width"]
			});
		}
	};
};
