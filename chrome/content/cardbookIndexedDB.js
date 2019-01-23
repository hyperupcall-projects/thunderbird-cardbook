if ("undefined" == typeof(cardbookIndexedDB)) {
	try {
		ChromeUtils.import("chrome://cardbook/content/cardbookRepository.js");
	}
	catch(e) {
		Components.utils.import("chrome://cardbook/content/cardbookRepository.js");
	}

	var cardbookIndexedDB = {

		get encryptionEnabled() {
			return cardbookPreferences.getBoolPref("extensions.cardbook.localDataEncryption", false);
		},

		// first step in the initial load data
		openDB: function () {
			// generic output when errors on DB
			cardbookRepository.cardbookDatabase.onerror = function(e) {
				wdw_cardbooklog.updateStatusProgressInformation("Database error : " + e.value, "Error");
			};

			var request = indexedDB.open(cardbookRepository.cardbookDatabaseName, cardbookRepository.cardbookDatabaseVersion);
		
			// when version changes
			// for the moment delete all and recreate one new empty
			request.onupgradeneeded = function(e) {
				var db = e.target.result;
				e.target.transaction.onerror = cardbookRepository.cardbookDatabase.onerror;

				if (db.objectStoreNames.contains("cards")) {
					db.deleteObjectStore("cards");
				}
				var store = db.createObjectStore("cards", {keyPath: "cbid", autoIncrement: false});
				store.createIndex("cacheuriIndex", "cacheuri", { unique: false });
			};

			// when success, call the observer for starting the load cache and maybe the sync
			request.onsuccess = function(e) {
				cardbookRepository.cardbookDatabase.db = e.target.result;
				cardbookUtils.notifyObservers("DBOpen");
			};

			// when error, call the observer for starting the load cache and maybe the sync
			request.onerror = function(e) {
				cardbookUtils.notifyObservers("DBOpen");
				cardbookRepository.cardbookDatabase.onerror(e);
			};
		},

		clearDB: async function () {
			if (!cardbookRepository.cardbookDatabase.db) await cardbookIndexedDB.openDB();
			var db = cardbookRepository.cardbookDatabase.db;
			var transaction = db.transaction(["cards"], "readwrite");
			var store = transaction.objectStore("cards");
			store.clear();
		},

		// check if the card is in a wrong encryption state
		// then decrypt the card if possible
		checkCard: async function (aDirPrefName, aCard) {
			try {
				if (cardbookIndexedDB.encryptionEnabled != 'encrypted' in aCard) {
					if ('encrypted' in aCard) {
						aCard = await cardbookEncryptor.decryptCard(aCard);
					}
					cardbookIndexedDB.addCard(aDirPrefName, aCard);
				} else {
					if ('encrypted' in aCard) {
						aCard = await cardbookEncryptor.decryptCard(aCard);
					}
				}
				return aCard;
			}
			catch(e) {
				wdw_cardbooklog.updateStatusProgressInformation("debug mode : Decryption failed e : " + e, "Error");
				throw new Error("failed to decrypt the card : " + e);
				// cardbookIndexedDB.onDecryptionFailed();
			}
		},

		// add or override the contact to the cache
		addCard: async function (aDirPrefName, aCard) {
			var storedCard = cardbookIndexedDB.encryptionEnabled ? (await cardbookEncryptor.encryptCard(aCard)) : aCard;
			var db = cardbookRepository.cardbookDatabase.db;
			var transaction = db.transaction(["cards"], "readwrite");
			var store = transaction.objectStore("cards");
			var cursorRequest = store.put(storedCard);
			cursorRequest.onsuccess = function(e) {
				if (cardbookIndexedDB.encryptionEnabled) {
					wdw_cardbooklog.updateStatusProgressInformationWithDebug2(aDirPrefName + " : debug mode : Contact " + aCard.fn + " written to encrypted DB");
				} else {
					wdw_cardbooklog.updateStatusProgressInformationWithDebug2(aDirPrefName + " : debug mode : Contact " + aCard.fn + " written to DB");
				}
			};
			
			cursorRequest.onerror = cardbookRepository.cardbookDatabase.onerror;
		},

		// delete the contact
		removeCard: function (aDirPrefName, aCard) {
			var db = cardbookRepository.cardbookDatabase.db;
			var transaction = db.transaction(["cards"], "readwrite");
			var store = transaction.objectStore("cards");
			var cursorRequest = store.delete(aCard.cbid);
			cursorRequest.onsuccess = function(e) {
				if (cardbookIndexedDB.encryptionEnabled) {
					wdw_cardbooklog.updateStatusProgressInformationWithDebug2(aDirPrefName + " : debug mode : Contact " + aCard.fn + " deleted from encrypted DB");
				} else {
					wdw_cardbooklog.updateStatusProgressInformationWithDebug2(aDirPrefName + " : debug mode : Contact " + aCard.fn + " deleted from DB");
				}
			};
			
			cursorRequest.onerror = cardbookRepository.cardbookDatabase.onerror;
		},

		// add the contact to the cache only if it is missing
		addCardIfMissing: function (aDirPrefName, aCard) {
			var db = cardbookRepository.cardbookDatabase.db;
			var transaction = db.transaction(["cards"], "readonly");
			var store = transaction.objectStore("cards");
			var cursorRequest = store.get(aCard.cbid);
		
			cursorRequest.onsuccess = function(e) {
				if (!(e.target.result != null)) {
					cardbookIndexedDB.addCard(aDirPrefName, aCard);
				}
			};
			
			cursorRequest.onerror = cardbookRepository.cardbookDatabase.onerror;
		},
		
		// once the DB is open, this is the second step for the AB
		// which use the DB caching
		loadCards: function (aDirPrefId, aDirPrefName, aMode, aCallback) {
			var cb = aCallback;
			var myMode = aMode;
			var db = cardbookRepository.cardbookDatabase.db;
			var keyRange = IDBKeyRange.bound(aDirPrefId, aDirPrefId + '\uffff');
			var transaction = db.transaction(["cards"], "readonly");
			var store = transaction.objectStore("cards");
			var countRequest = store.count(keyRange);
			var cursorRequest = store.getAll(keyRange);
		
			transaction.oncomplete = function() {
				cb(aDirPrefId);
			};

			countRequest.onsuccess = function(e) {
				cardbookRepository.cardbookServerSyncTotal[aDirPrefId] = countRequest.result;
			};

			countRequest.onerror = function(e) {
				cardbookRepository.cardbookDatabase.onerror(e);
			};

			const handleCard = async card => {
				try {
					card = await cardbookIndexedDB.checkCard(aDirPrefName, card);
				}
				catch(e) {
					cardbookRepository.cardbookServerSyncDone[aDirPrefId]++;
					return;
				}
				if (!card.deleted) {
					cardbookRepository.addCardToRepository(card, myMode, card.cacheuri);
					cardbookUtils.formatStringForOutput("cardLoadedFromCacheDB", [aDirPrefName, card.fn]);
				} else {
					if (cardbookRepository.cardbookFileCacheCards[aDirPrefId]) {
						cardbookRepository.cardbookFileCacheCards[aDirPrefId][card.cacheuri] = card;
					} else {
						cardbookRepository.cardbookFileCacheCards[aDirPrefId] = {};
						cardbookRepository.cardbookFileCacheCards[aDirPrefId][card.cacheuri] = card;
					}
				}
				cardbookRepository.cardbookServerSyncDone[aDirPrefId]++;
			};

			cursorRequest.onsuccess = async function(e) {
				var result = e.target.result;
				if (result) {
					for (var card of result) {
						handleCard(card);
					}
				}
			};

			cursorRequest.onerror = function(e) {
				cardbookRepository.cardbookDatabase.onerror(e);
			};
		},

		// once the DB is open, this is the second step for the AB
		// which use the DB caching
		getCardByCacheuri: function (aCacheuri, aCallback, aParams) {
			var cb = aCallback;
			var params = aParams;
			var db = cardbookRepository.cardbookDatabase.db;
			var transaction = db.transaction(["cards"], "readonly");
			var store = transaction.objectStore("cards");
			var keyRange = IDBKeyRange.bound(aCacheuri, aCacheuri + '\uffff');
			var cursorRequest = store.index('cacheuriIndex').getAll(keyRange);

			const handleCard = async card => {
				try {
					card = await cardbookIndexedDB.checkCard(cardbookPreferences.getName(card.dirPrefId), card);
				}
				catch(e) {
					return;
				}
				if (card.cacheuri == aCacheuri && card.dirPrefId == params.aDirPrefId) {
					cb(card, params);
				}
			};

			cursorRequest.onsuccess = async function(e) {
				var result = e.target.result;
				if (result) {
					for (var card of result) {
						handleCard(card);
					}
				}
			};

			cursorRequest.onerror = function(e) {
				cardbookRepository.cardbookDatabase.onerror(e);
			};
		},

		// remove an account
		removeAccount: function (aDirPrefId, aDirPrefName) {
			var db = cardbookRepository.cardbookDatabase.db;
			var transaction = db.transaction(["cards"], "readwrite");
			var store = transaction.objectStore("cards");
			var keyRange = IDBKeyRange.bound(aDirPrefId, aDirPrefId + '\uffff');
			var cursorRequest = store.getAll(keyRange);
		
			const handleCard = async card => {
				try {
					if ('encrypted' in card) {
						card = await cardbookEncryptor.decryptCard(card);
					}
					cardbookIndexedDB.removeCard(aDirPrefName, card);
				}
				catch(e) {
					wdw_cardbooklog.updateStatusProgressInformation("debug mode : Decryption failed e : " + e, "Error");
				}
			};

			cursorRequest.onsuccess = async function(e) {
				var result = e.target.result;
				if (result) {
					for (var card of result) {
						handleCard(card);
					}
				}
			};

			cursorRequest.onerror = function(e) {
				cardbookRepository.cardbookDatabase.onerror(e);
			};
		},

		// when all contacts were loaded from the cache
		// tells that it is finished
		itemsComplete: function (aDirPrefId) {
			cardbookRepository.cardbookDBResponse[aDirPrefId]++;
		},
		
		// load all contacts for an addressbook
		loadDB: function (aDirPrefId, aDirPrefName, aMode) {
			cardbookIndexedDB.loadCards(aDirPrefId, aDirPrefName, aMode, cardbookIndexedDB.itemsComplete);
		},

		// first step for getting the undos
		openUndoDB: function () {
			// generic output when errors on DB
			cardbookRepository.cardbookActionsDatabase.onerror = function(e) {
				wdw_cardbooklog.updateStatusProgressInformation("Undo Database error : " + e.value, "Error");
			};

			var request = indexedDB.open(cardbookRepository.cardbookActionsDatabaseName, cardbookRepository.cardbookActionsDatabaseVersion);
		
			// when version changes
			// for the moment delete all and recreate one new empty
			request.onupgradeneeded = function(e) {
				var db = e.target.result;
				e.target.transaction.onerror = cardbookRepository.cardbookActionsDatabase.onerror;

				if (db.objectStoreNames.contains("cardUndos")) {
					db.deleteObjectStore("cardUndos");
				}
				var store = db.createObjectStore("cardUndos", {keyPath: "undoId", autoIncrement: false});
			};

			request.onsuccess = function(e) {
				cardbookRepository.cardbookActionsDatabase.db = e.target.result;
				cardbookRepository.currentUndoId = Number(cardbookPreferences.getStringPref("extensions.cardbook.currentUndoId"));
				cardbookActions.setUndoAndRedoMenuAndButton();
			};

			request.onerror = function(e) {
				cardbookRepository.cardbookActionsDatabase.onerror(e);
			};
		},

		clearUndoDB: async function () {
			if (!cardbookRepository.cardbookActionsDatabaseName.db) await cardbookIndexedDB.openUndoDB();
			var db = cardbookRepository.cardbookActionsDatabase.db;
			var transaction = db.transaction(["cardUndos"], "readwrite");
			var store = transaction.objectStore("cardUndos");
			store.clear();
			cardbookRepository.currentUndoId = 0
			cardbookActions.saveCurrentUndoId();
			cardbookActions.setUndoAndRedoMenuAndButton();
		},

		// check if the card is in a wrong encryption state
		// then decrypt the card if possible
		checkUndoItem: async function (aItem) {
			try {
				if (cardbookIndexedDB.encryptionEnabled != 'encrypted' in aItem) {
					if ('encrypted' in aItem) {
						aItem = await cardbookEncryptor.decryptUndoItem(aItem);
					}
					cardbookIndexedDB.addUndoItem(aItem.undoId, aItem.undoCode, aItem.undoMessage, aItem.oldCards, aItem.newCards, true);
				} else {
					if ('encrypted' in aItem) {
						aItem = await cardbookEncryptor.decryptUndoItem(aItem);
					}
				}
				return aItem;
			}
			catch(e) {
				wdw_cardbooklog.updateStatusProgressInformation("debug mode : Undo decryption failed e : " + e, "Error");
				throw new Error("failed to decrypt the undo : " + e);
				// cardbookIndexedDB.onDecryptionFailed();
			}
		},

		// remove an undo action
		removeUndoItem: function (aUndoId) {
			var db = cardbookRepository.cardbookActionsDatabase.db;
			var transaction = db.transaction(["cardUndos"], "readwrite");
			var store = transaction.objectStore("cardUndos");
			var keyRange = IDBKeyRange.upperBound(aUndoId);
			var cursorRequest = store.delete(keyRange);
			cursorRequest.onsuccess = function(e) {
				if (cardbookIndexedDB.encryptionEnabled) {
					wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : undo(s) less than " + aUndoId + " deleted from encrypted undoDB");
				} else {
					wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : undo(s) less than " + aUndoId + " deleted from undoDB");
				}
			};
			
			cursorRequest.onerror = cardbookRepository.cardbookActionsDatabase.onerror;
		},

		// add an undo action
		addUndoItem: async function (aUndoId, aUndoCode, aUndoMessage, aOldCards, aNewCards, aExactId) {
			var undoItem = {undoId : aUndoId, undoCode : aUndoCode, undoMessage : aUndoMessage, oldCards: aOldCards, newCards: aNewCards};
			var storedItem = cardbookIndexedDB.encryptionEnabled ? (await cardbookEncryptor.encryptUndoItem(undoItem)) : undoItem;
			var db = cardbookRepository.cardbookActionsDatabase.db;
			var transaction = db.transaction(["cardUndos"], "readwrite");
			var store = transaction.objectStore("cardUndos");
			if (aExactId) {
				var keyRange = IDBKeyRange.only(aUndoId);
			} else {
				var keyRange = IDBKeyRange.lowerBound(aUndoId);
			}
			var cursorDeleteRequest = store.delete(keyRange);
			cursorDeleteRequest.onsuccess = function(e) {
				if (cardbookIndexedDB.encryptionEnabled) {
					if (aExactId) {
						wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : undo " + aUndoId + " deleted from encrypted undoDB");
					} else {
						wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : undos more than " + aUndoId + " deleted from encrypted undoDB");
					}
				} else {
					if (aExactId) {
						wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : undo " + aUndoId + " deleted from undoDB");
					} else {
						wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : undos more than " + aUndoId + " deleted from undoDB");
					}
				}

				var cursorAddRequest = store.put(storedItem);
				cursorAddRequest.onsuccess = function(e) {
					cardbookRepository.currentUndoId = aUndoId;
					cardbookActions.saveCurrentUndoId();
					cardbookActions.setUndoAndRedoMenuAndButton();
					if (cardbookIndexedDB.encryptionEnabled) {
						wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : undo " + aUndoId + " written to encrypted undoDB");
					} else {
						wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : undo " + aUndoId + " written to undoDB");
					}
					var maxUndoChanges = cardbookPreferences.getStringPref("extensions.cardbook.maxUndoChanges");
					var undoIdToDelete = aUndoId - maxUndoChanges;
					if (undoIdToDelete > 0) {
						cardbookIndexedDB.removeUndoItem(undoIdToDelete);
					}
				};
				
				cursorAddRequest.onerror = cardbookRepository.cardbookActionsDatabase.onerror;
			};

			cursorDeleteRequest.onerror = cardbookRepository.cardbookActionsDatabase.onerror;
		},

		// set the menu label for the undo and redo menu entries
		setUndoAndRedoMenuAndButton: function (aMenuName, aButtonName, aUndoId) {
			// CardBook tab not open or db not open
			// for the standalone window it was unpossible to use the menus menu_undo et menu_redo
			// so menu_undo1 and menu_redo1 were used
			if (!document.getElementById(aMenuName)) {
				if (!document.getElementById(aMenuName + "1")) {
					return;
				} else {
					var myMenu = document.getElementById(aMenuName + "1");
				}
			} else {
				var myMenu = document.getElementById(aMenuName);
			}
			if (!cardbookRepository.cardbookActionsDatabase.db) {
				return;
			}
			var db = cardbookRepository.cardbookActionsDatabase.db;
			var transaction = db.transaction(["cardUndos"], "readonly");
			var store = transaction.objectStore("cardUndos");
			var keyRange = IDBKeyRange.bound(aUndoId, aUndoId);
			var cursorRequest = store.getAll(keyRange);
		
			const handleItem = async item => {
				try {
					item = await cardbookIndexedDB.checkUndoItem(item);
				}
				catch(e) {
					return;
				}
				myMenu.removeAttribute('disabled');
				myMenu.setAttribute('label', cardbookRepository.strBundle.formatStringFromName(aMenuName + ".long.label", [item.undoMessage], 1));
				if (document.getElementById(aButtonName)) {
					document.getElementById(aButtonName).removeAttribute('disabled');
				}
			};

			cursorRequest.onsuccess = async function(e) {
				var result = e.target.result;
				if (result && result.length != 0) {
					for (var item of result) {
						handleItem(item);
					}
				} else {
					myMenu.setAttribute('disabled', 'true');
					myMenu.setAttribute('label', cardbookRepository.strBundle.GetStringFromName(aMenuName + ".short.label"));
					if (document.getElementById(aButtonName)) {
						document.getElementById(aButtonName).setAttribute('disabled', 'true');
					}
				}
			};
			
			cursorRequest.onerror = function(e) {
				cardbookRepository.cardbookActionsDatabase.onerror(e);
			};
		},

		// do the undo action
		executeUndoItem: function () {
			var db = cardbookRepository.cardbookActionsDatabase.db;
			var transaction = db.transaction(["cardUndos"], "readonly");
			var store = transaction.objectStore("cardUndos");
			var keyRange = IDBKeyRange.bound(cardbookRepository.currentUndoId, cardbookRepository.currentUndoId);
			var cursorRequest = store.getAll(keyRange);
		
			const handleItem = async item => {
				try {
					item = await cardbookIndexedDB.checkUndoItem(item);
				}
				catch(e) {
					return;
				}
				var myTopic = "undoActionDone";
				var myActionId = cardbookActions.startAction(myTopic, [item.undoMessage]);
				for (var i = 0; i < item.newCards.length; i++) {
					var myCard = item.newCards[i];
					wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : executing undo " + cardbookRepository.currentUndoId + " deleting myCard.uid : "+ myCard.uid.toSource());
					cardbookRepository.deleteCards([myCard], myActionId);
				}
				for (var i = 0; i < item.oldCards.length; i++) {
					var myCard = item.oldCards[i];
					wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : executing undo " + cardbookRepository.currentUndoId + " adding myCard.uid : "+ myCard.uid.toSource());
					cardbookRepository.saveCard({}, myCard, myActionId, false);
				}
				cardbookRepository.currentUndoId--;
				cardbookActions.saveCurrentUndoId();
				cardbookActions.setUndoAndRedoMenuAndButton();
				cardbookActions.endAction(myActionId);
			};

			cursorRequest.onsuccess = async function(e) {
				var result = e.target.result;
				if (result) {
					for (var item of result) {
						handleItem(item);
					}
				}
			};

			cursorRequest.onerror = function(e) {
				cardbookRepository.cardbookActionsDatabase.onerror(e);
			};
		},

		// do the redo action
		executeRedoItem: function () {
			var db = cardbookRepository.cardbookActionsDatabase.db;
			var transaction = db.transaction(["cardUndos"], "readonly");
			var store = transaction.objectStore("cardUndos");
			var nextUndoId = cardbookRepository.currentUndoId;
			nextUndoId++;
			var keyRange = IDBKeyRange.bound(nextUndoId, nextUndoId);
			var cursorRequest = store.getAll(keyRange);
		
			const handleItem = async item => {
				try {
					item = await cardbookIndexedDB.checkUndoItem(item);
				}
				catch(e) {
					return;
				}
				var myTopic = "redoActionDone";
				var myActionId = cardbookActions.startAction(myTopic, [item.undoMessage]);
				for (var i = 0; i < item.oldCards.length; i++) {
					var myCard = item.oldCards[i];
					wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : executing redo " + nextUndoId + " deleting myCard.uid : "+ myCard.uid.toSource());
					cardbookRepository.deleteCards([myCard], myActionId);
				}
				for (var i = 0; i < item.newCards.length; i++) {
					var myCard = item.newCards[i];
					wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : executing redo " + nextUndoId + " adding myCard.uid : "+ myCard.uid.toSource());
					cardbookRepository.saveCard({}, myCard, myActionId, false);
				}
				cardbookRepository.currentUndoId++;
				cardbookActions.saveCurrentUndoId();
				cardbookActions.setUndoAndRedoMenuAndButton();
				cardbookActions.endAction(myActionId);
			};

			cursorRequest.onsuccess = async function(e) {
				var result = e.target.result;
				if (result) {
					for (var item of result) {
						handleItem(item);
					}
				}
			};

			cursorRequest.onerror = function(e) {
				cardbookRepository.cardbookActionsDatabase.onerror(e);
			};
		},

		feedbackProgress: function(aMessage, aProgress) {
			var statusTextField = document.getElementById('statusText');
			var progressMeter = document.getElementById('statusbar-icon');
			var progressMeterContainer = document.getElementById('statusbar-progresspanel');
			if (!statusTextField || !progressMeter || !progressMeterContainer) {
				return;
			}
			if (aProgress >= 100) {
				statusTextField.label = '';
				progressMeterContainer.collapsed = true;
			} else {
				statusTextField.label = aMessage;
				if (progressMeter <= 0) {
					progressMeter.value = 0;
					progressMeter.mode = 'undetermined';
				} else {
					progressMeter.value = aProgress;
					progressMeter.mode = 'determined';
				}
				progressMeterContainer.collapsed = false;
			}
		},

		encryptAll: function() {
			var db = cardbookRepository.cardbookDatabase.db;
			var cardsTransaction = db.transaction(["cards"], "readonly");
			var cardsStore = cardsTransaction.objectStore("cards");
			var cardsGetAllRequest = cardsStore.getAll();

			cardsGetAllRequest.onsuccess = function(e) {
				var result = e.target.result;
				if (result) {
					for (var card of result) {
						try {
							if (!("encrypted" in card)) {
								cardbookIndexedDB.addCard(cardbookPreferences.getName(card.dirPrefId), card);
							}
						}
						catch(e) {
							wdw_cardbooklog.updateStatusProgressInformation("debug mode : Encryption failed e : " + e, "Error");
							// cardbookIndexedDB.onDecryptionFailed();
						}
					}
				}
			};

			cardsGetAllRequest.onerror = (e) => {
				cardbookRepository.cardbookDatabase.onerror(e);
			};
            
			var undoDB = cardbookRepository.cardbookActionsDatabase.db;
			var undoTransaction = undoDB.transaction(["cardUndos"], "readonly");
			var undoStore = undoTransaction.objectStore("cardUndos");
			var undoGetAllRequest = undoStore.getAll();
            
			undoGetAllRequest.onsuccess = function(e) {
				var result = e.target.result;
				if (result) {
					for (var item of result) {
						try {
							if (!("encrypted" in item)) {
								cardbookIndexedDB.addUndoItem(item.undoId, item.undoCode, item.undoMessage, item.oldCards, item.newCards, true);
							}
						}
						catch(e) {
							wdw_cardbooklog.updateStatusProgressInformation("debug mode : Encryption failed e : " + e, "Error");
							// cardbookIndexedDB.onDecryptionFailed();
						}
					}
				}
			};
            
			undoGetAllRequest.onerror = (e) => {
				cardbookRepository.cardbookActionsDatabase.onerror(e);
			};
			// cardbookActions.finishProcess(process);
			// cardbookActions.addEvent(cardbookRepository.strBundle.GetStringFromName("localDataEncryptionActivityEnded"), "editItem");
		},

		decryptAll: async function() {
			// var process = cardbookActions.initProcess(cardbookRepository.strBundle.GetStringFromName("localDataDecryptionActivityStarted"), cardbookRepository.strBundle.GetStringFromName("cardbookTitle"), "CardBook", "editItem");
			// var completeProcessCount = 0;
			var db = cardbookRepository.cardbookDatabase.db;
			var cardsTransaction = db.transaction(["cards"], "readonly");
			var cardsStore = cardsTransaction.objectStore("cards");
			var cardsGetAllRequest = cardsStore.getAll();

			const handleCard = async card => {
				try {
					if ("encrypted" in card) {
						card = await cardbookEncryptor.decryptCard(card);
						cardbookIndexedDB.addCard(cardbookPreferences.getName(card.dirPrefId), card);
					}
				}
				catch(e) {
					wdw_cardbooklog.updateStatusProgressInformation("debug mode : Decryption failed e : " + e, "Error");
					// cardbookIndexedDB.onDecryptionFailed();
				}
			};

			cardsGetAllRequest.onsuccess = async function(e) {
				var result = e.target.result;
				if (result) {
					for (var item of result) {
						handleCard(item);
					}
				}
			};

			cardsGetAllRequest.onerror = (e) => {
				cardbookRepository.cardbookDatabase.onerror(e);
			};
            
			var undoDB = cardbookRepository.cardbookActionsDatabase.db;
			var undoTransaction = undoDB.transaction(["cardUndos"], "readonly");
			var undoStore = undoTransaction.objectStore("cardUndos");
			var undoGetAllRequest = undoStore.getAll();
            
			const handleItem = async item => {
				try {
					if ("encrypted" in item) {
						item = await cardbookEncryptor.decryptUndoItem(item);
						cardbookIndexedDB.addUndoItem(item.undoId, item.undoCode, item.undoMessage, item.oldCards, item.newCards, true);
					}
				}
				catch(e) {
					wdw_cardbooklog.updateStatusProgressInformation("debug mode : Decryption failed e : " + e, "Error");
					// cardbookIndexedDB.onDecryptionFailed();
				}
			};

			undoGetAllRequest.onsuccess = async function(e) {
				var result = e.target.result;
				if (result) {
					for (var item of result) {
						handleItem(item);
					}
				}
			};
            
			undoGetAllRequest.onerror = (e) => {
				cardbookRepository.cardbookActionsDatabase.onerror(e);
			};
			// cardbookActions.finishProcess(process);
			// cardbookActions.addEvent(cardbookRepository.strBundle.GetStringFromName("localDataDecryptionActivityEnded"), "editItem");
		},

		onDecryptionFailed: function () {
			wdw_cardbooklog.updateStatusProgressInformation("debug mode : Decryption failed due to missing or mismatched secret key. Starting auto recovery...", "Error");
			cardbookEncryptor.resetKey();
			cardbookIndexedDB.clearDB();
			cardbookIndexedDB.clearUndoDB();
		}

	};
};

