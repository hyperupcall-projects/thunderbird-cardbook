if ("undefined" == typeof(cardBookSideBarPrefObserver)) {
	try {
		ChromeUtils.import("resource://gre/modules/Services.jsm");
	}
	catch(e) {
		Components.utils.import("resource://gre/modules/Services.jsm");
	}

	var cardBookSideBarPrefObserver = {
		register: function() {
			cardBookPrefObserverRepository.registerAll(this);
		},
		
		unregister: function() {
			cardBookPrefObserverRepository.unregisterAll(this);
		},
		
		observe: function(aSubject, aTopic, aData) {
			switch (aData) {
				case "exclusive":
					wdw_cardbookContactsSidebar.loadAB();
					break;
				case "preferEmailPref":
					wdw_cardbookContactsSidebar.onABChange();
					break;
			}
		}
	};
};

if ("undefined" == typeof(cardBookSideBarObserver)) {
	try {
		ChromeUtils.import("resource://gre/modules/Services.jsm");
	}
	catch(e) {
		Components.utils.import("resource://gre/modules/Services.jsm");
	}

	var cardBookSideBarObserver = {
		register: function() {
			cardBookObserverRepository.registerAll(this);
		},
		
		unregister: function() {
			cardBookObserverRepository.unregisterAll(this);
		},
		
		observe: function(aSubject, aTopic, aData) {
			switch (aTopic) {
				case "cardbook.accountsLoaded":
				case "cardbook.ABAddedDirect":
				case "cardbook.ABRemovedDirect":
				case "cardbook.ABModifiedDirect":
					wdw_cardbookContactsSidebar.loadAB();
					break;
				case "cardbook.syncRunning":
					wdw_cardbookContactsSidebar.onABChange(aData);
					break;
				case "cardbook.catAddedIndirect":
				case "cardbook.cardAddedIndirect":
				case "cardbook.cardRemovedIndirect":
				case "cardbook.cardRemovedDirect":
				case "cardbook.cardModifiedIndirect":
				case "cardbook.cardPasted":
				case "cardbook.cardDragged":
				case "cardbook.cardImportedFromFile":
				case "cardbook.catAddedDirect":
				case "cardbook.catRemovedIndirect":
				case "cardbook.catRemovedDirect":
				case "cardbook.catModifiedIndirect":
				case "cardbook.catModifiedDirect":
				case "cardbook.cardAddedDirect":
				case "cardbook.cardModifiedDirect":
					wdw_cardbookContactsSidebar.onABChange();
					break;
				case "cardbook.preferencesChanged":
					wdw_cardbookContactsSidebar.onRestrictionsChanged();
					break;
				case "cardbook.identityChanged":
					wdw_cardbookContactsSidebar.onIdentityChanged(aData);
					break;
			}
		}
	};
};
