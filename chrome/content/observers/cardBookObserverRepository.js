if ("undefined" == typeof(cardBookPrefObserverRepository)) {
	try {
		ChromeUtils.import("resource://gre/modules/Services.jsm");
	}
	catch(e) {
		Components.utils.import("resource://gre/modules/Services.jsm");
	}

	var cardBookPrefObserverRepository = {
		registerAll: function(aPrefObserver) {
			aPrefObserver.branch = Components.classes["@mozilla.org/preferences-service;1"].getService(Components.interfaces.nsIPrefService).getBranch("extensions.cardbook.");
			if (!("addObserver" in aPrefObserver.branch)) {
				aPrefObserver.branch.QueryInterface(Components.interfaces.nsIPrefBranch);
			}
			aPrefObserver.branch.addObserver("", aPrefObserver, false);
		},
		
		unregisterAll: function(aPrefObserver) {
			aPrefObserver.branch.removeObserver("", aPrefObserver);
		}
	};
};

if ("undefined" == typeof(cardBookObserverRepository)) {
	try {
		ChromeUtils.import("resource://gre/modules/Services.jsm");
	}
	catch(e) {
		Components.utils.import("resource://gre/modules/Services.jsm");
	}

	var cardBookObserverRepository = {
		registerAll: function(aObserver) {
			Services.obs.addObserver(aObserver, "cardbook.catModifiedIndirect", false);
			Services.obs.addObserver(aObserver, "cardbook.catModifiedDirect", false);
			Services.obs.addObserver(aObserver, "cardbook.catRemovedIndirect", false);
			Services.obs.addObserver(aObserver, "cardbook.catRemovedDirect", false);
			Services.obs.addObserver(aObserver, "cardbook.catAddedIndirect", false);
			Services.obs.addObserver(aObserver, "cardbook.catAddedDirect", false);

			Services.obs.addObserver(aObserver, "cardbook.ABAddedDirect", false);
			Services.obs.addObserver(aObserver, "cardbook.ABRemovedDirect", false);
			Services.obs.addObserver(aObserver, "cardbook.ABModifiedDirect", false);

			Services.obs.addObserver(aObserver, "cardbook.cardAddedIndirect", false);
			Services.obs.addObserver(aObserver, "cardbook.cardAddedDirect", false);
			Services.obs.addObserver(aObserver, "cardbook.cardRemovedIndirect", false);
			Services.obs.addObserver(aObserver, "cardbook.cardRemovedDirect", false);
			Services.obs.addObserver(aObserver, "cardbook.cardModifiedIndirect", false);
			Services.obs.addObserver(aObserver, "cardbook.cardModifiedDirect", false);

			Services.obs.addObserver(aObserver, "cardbook.syncRunning", false);
			Services.obs.addObserver(aObserver, "cardbook.cardPasted", false);
			Services.obs.addObserver(aObserver, "cardbook.cardDragged", false);
			Services.obs.addObserver(aObserver, "cardbook.cardImportedFromFile", false);

			Services.obs.addObserver(aObserver, "cardbook.DBOpen", false);
			Services.obs.addObserver(aObserver, "cardbook.complexSearchInitLoaded", false);
			Services.obs.addObserver(aObserver, "cardbook.complexSearchLoaded", false);
			Services.obs.addObserver(aObserver, "cardbook.accountsLoaded", false);

			Services.obs.addObserver(aObserver, "cardbook.preferencesChanged", false);
			
			Services.obs.addObserver(aObserver, "cardbook.identityChanged", false);
		},
		
		unregisterAll: function(aObserver) {
			Services.obs.removeObserver(aObserver, "cardbook.catModifiedIndirect");
			Services.obs.removeObserver(aObserver, "cardbook.catModifiedDirect");
			Services.obs.removeObserver(aObserver, "cardbook.catRemovedIndirect");
			Services.obs.removeObserver(aObserver, "cardbook.catRemovedDirect");
			Services.obs.removeObserver(aObserver, "cardbook.catAddedIndirect");
			Services.obs.removeObserver(aObserver, "cardbook.catAddedDirect");

			Services.obs.removeObserver(aObserver, "cardbook.ABAddedDirect");
			Services.obs.removeObserver(aObserver, "cardbook.ABRemovedDirect");
			Services.obs.removeObserver(aObserver, "cardbook.ABModifiedDirect");

			Services.obs.removeObserver(aObserver, "cardbook.cardAddedIndirect");
			Services.obs.removeObserver(aObserver, "cardbook.cardAddedDirect");
			Services.obs.removeObserver(aObserver, "cardbook.cardRemovedIndirect");
			Services.obs.removeObserver(aObserver, "cardbook.cardRemovedDirect");
			Services.obs.removeObserver(aObserver, "cardbook.cardModifiedIndirect");
			Services.obs.removeObserver(aObserver, "cardbook.cardModifiedDirect");

			Services.obs.removeObserver(aObserver, "cardbook.syncRunning");
			Services.obs.removeObserver(aObserver, "cardbook.cardPasted");
			Services.obs.removeObserver(aObserver, "cardbook.cardDragged");
			Services.obs.removeObserver(aObserver, "cardbook.cardImportedFromFile");

			Services.obs.removeObserver(aObserver, "cardbook.DBOpen");
			Services.obs.removeObserver(aObserver, "cardbook.complexSearchInitLoaded");
			Services.obs.removeObserver(aObserver, "cardbook.complexSearchLoaded");
			Services.obs.removeObserver(aObserver, "cardbook.accountsLoaded");

			Services.obs.removeObserver(aObserver, "cardbook.preferencesChanged");

			Services.obs.removeObserver(aObserver, "cardbook.identityChanged");
		}
	};
};
