if ("undefined" == typeof(cardbookIndexedDB)) {
	try {
		ChromeUtils.import("chrome://cardbook/content/cardbookRepository.js");
	}
	catch(e) {
		Components.utils.import("chrome://cardbook/content/cardbookRepository.js");
	}

	var cardbookIndexedDB = {

		get encryptionEnabled() {
			return cardbookPreferences.getBoolPref("extensions.cardbook.localDataEncryption.enabled", false);
		},

		// first step in the initial load data
		openDB: function () {
			return new Promise((resolve, reject) => {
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
				resolve();
			};

			// when error, call the observer for starting the load cache and maybe the sync
			request.onerror = function(e) {
				cardbookUtils.notifyObservers("DBOpen");
				cardbookRepository.cardbookDatabase.onerror(e);
				reject(e);
			};

			cardbookPreferences.addObserver(key => {
				if (key !== "extensions.cardbook.localDataEncryption.enabled") return;
				if (cardbookIndexedDB.encryptionEnabled) {
					cardbookIndexedDB.encryptAll();
				} else {
					cardbookIndexedDB.decryptAll();
				}
			});
			});
		},

		clearDB: async function () {
			if (!cardbookRepository.cardbookDatabase.db) await cardbookIndexedDB.openDB();
			var db = cardbookRepository.cardbookDatabase.db;
			var transaction = db.transaction(["cards"], "readwrite");
			var store = transaction.objectStore("cards");
			store.clear();
		},

		// add the contact to the cache only if it is missing
		addItemIfMissing: function (aDirPrefIdName, aCard) {
			var prefName = aDirPrefIdName;
			var card = aCard;
			var db = cardbookRepository.cardbookDatabase.db;
			var transaction = db.transaction(["cards"], "readonly");
			var store = transaction.objectStore("cards");
			var cursorRequest = store.get(aCard.cbid);
		
			cursorRequest.onsuccess = function(e) {
				if (!(e.target.result != null)) {
					cardbookIndexedDB.addItem(prefName, card);
				}
			};
			
			cursorRequest.onerror = cardbookRepository.cardbookDatabase.onerror;
		},
		
		// add or override the contact to the cache
		addItem: async function (aDirPrefIdName, aCard) {
			var storedCard = cardbookIndexedDB.encryptionEnabled ? (await cardbookEncryptor.encryptCard(aCard)) : aCard;
			var db = cardbookRepository.cardbookDatabase.db;
			var transaction = db.transaction(["cards"], "readwrite");
			var store = transaction.objectStore("cards");
			var cursorRequest = store.put(storedCard);
			cursorRequest.onsuccess = function(e) {
				wdw_cardbooklog.updateStatusProgressInformationWithDebug2(aDirPrefIdName + " : debug mode : Contact " + aCard.fn + " written to DB");
			};
			
			cursorRequest.onerror = cardbookRepository.cardbookDatabase.onerror;
		},

		// delete the contact
		removeItem: function (aDirPrefIdName, aCard) {
			var db = cardbookRepository.cardbookDatabase.db;
			var transaction = db.transaction(["cards"], "readwrite");
			var store = transaction.objectStore("cards");
			var cursorRequest = store.delete(aCard.cbid);
			cursorRequest.onsuccess = function(e) {
				wdw_cardbooklog.updateStatusProgressInformationWithDebug2(aDirPrefIdName + " : debug mode : Contact " + aCard.fn + " deleted from DB");
			};
			
			cursorRequest.onerror = cardbookRepository.cardbookDatabase.onerror;
		},

		// once the DB is open, this is the second step for the AB
		// which use the DB caching
		loadItems: function (aDirPrefId, aDirPrefName, aMode, aCallback) {
			var cb = aCallback;
			var myMode = aMode;
			var db = cardbookRepository.cardbookDatabase.db;
			var keyRange = IDBKeyRange.bound(aDirPrefId, aDirPrefId + '\uffff');
			var transaction = db.transaction(["cards"], "readonly");
			var store = transaction.objectStore("cards");
			var countRequest = store.count(keyRange);
			var cursorRequest = store.openCursor(keyRange);
		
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
					if ('encrypted' in card)
						card = await cardbookEncryptor.decryptCard(card);
				}
				catch(e) {
					cardbookIndexedDB.onDecryptionFailed();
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

			cursorRequest.onsuccess = function(e) {
				var result = e.target.result;
				if (result) {
					if (cardbookIndexedDB.encryptionEnabled != 'encrypted' in result.value) {
						return cardbookIndexedDB.onMismatchedEncryptionStateDetected();
					}
					handleCard(result.value);
					result.continue();
				}
			};

			cursorRequest.onerror = function(e) {
				cardbookRepository.cardbookDatabase.onerror(e);
			};
		},

		// once the DB is open, this is the second step for the AB
		// which use the DB caching
		getItemByCacheuri: function (aCacheuri, aCallback, aParams) {
			var cb = aCallback;
			var params = aParams;
			var db = cardbookRepository.cardbookDatabase.db;
			var transaction = db.transaction(["cards"], "readonly");
			var store = transaction.objectStore("cards");
			var keyRange = IDBKeyRange.bound(aCacheuri, aCacheuri + '\uffff');
			var cursorRequest = store.index('cacheuriIndex').openCursor(keyRange);

			const handleCard = async card => {
				try {
					if ('encrypted' in card)
						card = await cardbookEncryptor.decryptCard(card);
				}
				catch(e) {
					cardbookIndexedDB.onDecryptionFailed();
					return;
				}
				if (card.cacheuri == aCacheuri && card.dirPrefId == params.aDirPrefId) {
					cb(card, params);
				}
			};

			cursorRequest.onsuccess = function(e) {
				var result = e.target.result;
				if (result) {
					if (cardbookIndexedDB.encryptionEnabled != 'encrypted' in result.value) {
						return cardbookIndexedDB.onMismatchedEncryptionStateDetected();
					}
					handleCard(result.value);
					result.continue();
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
			var cursorRequest = store.openCursor(keyRange);
		
			cursorRequest.onsuccess = function(e) {
				var result = e.target.result;
				if (result) {
					cardbookIndexedDB.removeItem(aDirPrefName, result.value);
					result.continue();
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
			cardbookIndexedDB.loadItems(aDirPrefId, aDirPrefName, aMode, cardbookIndexedDB.itemsComplete);
		},

		// first step for getting the undos
		openUndoDB: function () {
			return new Promise((resolve, reject) => {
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
				resolve();
			};

			request.onerror = function(e) {
				cardbookRepository.cardbookActionsDatabase.onerror(e);
				reject(e);
			};
			});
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
			var cursorRequest = store.openCursor(keyRange);
		
			cursorRequest.onsuccess = function(e) {
				var result = e.target.result;
				if (result) {
					myMenu.removeAttribute('disabled');
					myMenu.setAttribute('label', cardbookRepository.strBundle.formatStringFromName(aMenuName + ".long.label", [result.value.undoMessage], 1));
					if (document.getElementById(aButtonName)) {
						document.getElementById(aButtonName).removeAttribute('disabled');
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

		// remove an undo action
		removeUndoItem: function (aUndoId) {
			var db = cardbookRepository.cardbookActionsDatabase.db;
			var transaction = db.transaction(["cardUndos"], "readwrite");
			var store = transaction.objectStore("cardUndos");
			var keyRange = IDBKeyRange.upperBound(aUndoId);
			var cursorRequest = store.delete(keyRange);
			cursorRequest.onsuccess = function(e) {
				wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : undo(s) less than " + aUndoId + " deleted from undoDB");
			};
			
			cursorRequest.onerror = cardbookRepository.cardbookActionsDatabase.onerror;
		},

		// add an undo action
		addUndoItem: async function (aUndoId, aUndoCode, aUndoMessage, aOldCards, aNewCards) {
			var undoItem = {undoId : aUndoId, undoCode : aUndoCode, undoMessage : aUndoMessage, oldCards: aOldCards, newCards: aNewCards};
			var storedItem = cardbookIndexedDB.encryptionEnabled ? (await cardbookEncryptor.encryptUndoItem(undoItem)) : undoItem;
			var db = cardbookRepository.cardbookActionsDatabase.db;
			var transaction = db.transaction(["cardUndos"], "readwrite");
			var store = transaction.objectStore("cardUndos");
			var keyRange = IDBKeyRange.lowerBound(aUndoId);
			var cursorDeleteRequest = store.delete(keyRange);
			cursorDeleteRequest.onsuccess = function(e) {
				wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : undo(s) more than " + aUndoId + " deleted from undoDB");

				var cursorAddRequest = store.put(storedItem);
				cursorAddRequest.onsuccess = function(e) {
					cardbookRepository.currentUndoId = aUndoId;
					cardbookActions.saveCurrentUndoId();
					cardbookActions.setUndoAndRedoMenuAndButton();
					wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : undo " + aUndoId + " written to undoDB");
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

		// do the undo action
		executeUndoItem: function () {
			var db = cardbookRepository.cardbookActionsDatabase.db;
			var transaction = db.transaction(["cardUndos"], "readonly");
			var store = transaction.objectStore("cardUndos");
			var keyRange = IDBKeyRange.bound(cardbookRepository.currentUndoId, cardbookRepository.currentUndoId);
			var cursorRequest = store.openCursor(keyRange);
		
			cursorRequest.onsuccess = async function(e) {
				var result = e.target.result;
				if (result) {
					try {
						if (cardbookIndexedDB.encryptionEnabled != 'encrypted' in result.value) {
							return cardbookIndexedDB.onMismatchedEncryptionStateDetected();
						}
						var item = 'encrypted' in result.value ? (await cardbookEncryptor.decryptUndoItem(result.value)) : result.value;
					}
					catch(e) {
						cardbookIndexedDB.onDecryptionFailed();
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
				}
			};
			
			cursorRequest.onerror = function(e) {
				cardbookRepository.cardbookActionsDatabase.onerror(e);
			};
		},

		// do the redo action
		executeRedoItem: async function () {
			var db = cardbookRepository.cardbookActionsDatabase.db;
			var transaction = db.transaction(["cardUndos"], "readonly");
			var store = transaction.objectStore("cardUndos");
			var nextUndoId = cardbookRepository.currentUndoId;
			nextUndoId++;
			var keyRange = IDBKeyRange.bound(nextUndoId, nextUndoId);
			var cursorRequest = store.openCursor(keyRange);
		
			cursorRequest.onsuccess = async function(e) {
				var result = e.target.result;
				if (result) {
					try {
						if (cardbookIndexedDB.encryptionEnabled != 'encrypted' in result.value) {
							return cardbookIndexedDB.onMismatchedEncryptionStateDetected();
						}
						var item = 'encrypted' in result.value ? (await cardbookEncryptor.decryptUndoItem(result.value)) : result.value;
					}
					catch(e) {
						cardbookIndexedDB.onDecryptionFailed();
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

		encryptAll: async function() {
			Services.prompt.alert(null, cardbookRepository.strBundle.GetStringFromName('alertLocalDataEncryptionEnabledTitle'), cardbookRepository.strBundle.GetStringFromName('alertLocalDataEncryptionEnabledMessage'));

			var db = cardbookRepository.cardbookDatabase.db;

			var process = cardbookActions.initProcess(cardbookRepository.strBundle.GetStringFromName("localDataEncryptionActivityStarted"), cardbookRepository.strBundle.GetStringFromName("cardbookTitle"), "CardBook", "editItem");
			var completeProcessCount = 0;
			await Promise.all([
				new Promise((resolve, reject) => {
					// this may fail if the DB is not initialized yet.
					var cardsTransaction = db.transaction(["cards"], "readonly");
					var cardsStore = cardsTransaction.objectStore("cards");
					var cardsGetAllRequest = cardsStore.getAll();
					var encryptedCards = [];
					cardsGetAllRequest.onsuccess = async (e) => {
						const result = e.target.result;
						if (!result || result.length == 0) return;
						this.feedbackProgress(cardbookRepository.strBundle.GetStringFromName("cardEncryptionStarted"), 0);
						for (const card of result) {
							if (!("encrypted" in card)) {
								encryptedCards.push(await cardbookEncryptor.encryptCard(card));
							}
						}
						const updateTransaction = db.transaction(["cards"], "readwrite");
						const store = updateTransaction.objectStore("cards");
						let completeCount = 0;
						for (const card of encryptedCards) {
							const progress = completeCount / encryptedCards.length;
							this.feedbackProgress(cardbookRepository.strBundle.formatStringFromName("cardEncryptionRunning", [completeCount + 1, encryptedCards.length], 2), Math.floor(progress * 100));
							await new Promise((resolve, reject) => {
								var cursor = store.put(card);
								cursor.onsuccess = resolve;
								cursor.onerror = reject;
							});
							completeCount++;
						}
						this.feedbackProgress("", 100);
						wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : " + encryptedCards.length + " cards in the DB are encrypted.");
						completeProcessCount++;
						process.setProgress(cardbookRepository.strBundle.GetStringFromName("localDataEncryptionActivityRunning"), completeProcessCount, 2);
						resolve();
					};
					cardsGetAllRequest.onerror = (e) => {
						this.feedbackProgress(e, 100);
						cardbookRepository.cardbookDatabase.onerror(e);
						reject(e);
					};
				}).catch(e => {}),
				new Promise((resolve, reject) => {
					// this may fail if the DB is not initialized yet.
					var undoTransaction = db.transaction(["cardUndos"], "readonly");
					var undoStore = undoTransaction.objectStore("cardUndos");
					var encryptedUndos = [];
					undoGetAllRequest.onsuccess = async (e) => {
						const result = e.target.result;
						if (!result || result.length == 0) return;
						this.feedbackProgress(cardbookRepository.strBundle.GetStringFromName("undoItemEncryptionStarted"), 0);
						for (const undoItem of result) {
							if (!("encrypted" in undoItem)) {
								encryptedUndos.push(await cardbookEncryptor.encryptUndoItem(undoItem));
							}
						}
						const updateTransaction = db.transaction(["cardUndos"], "readwrite");
						const store = updateTransaction.objectStore("cardUndos");
						let completeCount = 0;
						for (const undoItem of encryptedUndos) {
							const progress = completeCount / encryptedUndos.length;
							this.feedbackProgress(cardbookRepository.strBundle.formatStringFromName("undoItemEncryptionRunning", [completeCount + 1, encryptedUndos.length], 2), Math.floor(progress * 100));
							await new Promise((resolve, reject) => {
								var cursor = store.put(undoItem);
								cursor.onsuccess = resolve;
								cursor.onerror = reject;
							});
							completeCount++;
						}
						this.feedbackProgress("", 100);
						wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : " + encryptedUndos.length + " items in the undoDB are encrypted.");
						completeProcessCount++;
						process.setProgress(cardbookRepository.strBundle.GetStringFromName("localDataEncryptionActivityRunning"), completeProcessCount, 2);
						resolve();
					};
					undoGetAllRequest.onerror = (e) => {
						this.feedbackProgress(e, 100);
						cardbookRepository.cardbookActionsDatabase.onerror(e);
						reject(e);
					};
				}).catch(e => {})
			]);
			cardbookActions.finishProcess(process);
			cardbookActions.addEvent(cardbookRepository.strBundle.GetStringFromName("localDataEncryptionActivityEnded"), "editItem");
		},

		decryptAll: async function() {
			Services.prompt.alert(null, cardbookRepository.strBundle.GetStringFromName('alertLocalDataEncryptionDisabledTitle'), cardbookRepository.strBundle.GetStringFromName('alertLocalDataEncryptionDisabledMessage'));

			var db = cardbookRepository.cardbookDatabase.db;

			var process = cardbookActions.initProcess(cardbookRepository.strBundle.GetStringFromName("localDataDecryptionActivityStarted"), cardbookRepository.strBundle.GetStringFromName("cardbookTitle"), "CardBook", "editItem");
			var completeProcessCount = 0;
			await Promise.all([
				new Promise((resolve, reject) => {
					// this may fail if the DB is not initialized yet.
					var cardsTransaction = db.transaction(["cards"], "readonly");
					var cardsStore = cardsTransaction.objectStore("cards");
					var cardsGetAllRequest = cardsStore.getAll();
					var decryptedCards = [];
					cardsGetAllRequest.onsuccess = async (e) => {
						const result = e.target.result;
						if (!result || result.length == 0) return;
						this.feedbackProgress(cardbookRepository.strBundle.GetStringFromName("cardDecryptionStarted"), 0);
						for (const card of result) {
							if ("encrypted" in card) {
								try {
									decryptedCards.push(await cardbookEncryptor.decryptCard(card));
								}
								catch(e) {
									this.feedbackProgress(e, 100);
									cardbookIndexedDB.onDecryptionFailed();
									reject(e);
									return;
								}
							}
						}
						const updateTransaction = db.transaction(["cards"], "readwrite");
						const store = updateTransaction.objectStore("cards");
						let completeCount = 0;
						for (const card of decryptedCards) {
							const progress = completeCount / decryptedCards.length;
							this.feedbackProgress(cardbookRepository.strBundle.formatStringFromName("cardDecryptionRunning", [completeCount + 1, decryptedCards.length], 2), Math.floor(progress * 100));
							await new Promise((resolve, reject) => {
								var cursor = store.put(card);
								cursor.onsuccess = resolve;
								cursor.onerror = reject;
							});
							completeCount++;
						}
						this.feedbackProgress("", 100);
						wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : " + decryptedCards.length + " cards in the DB are decrypted.");
						completeProcessCount++;
						process.setProgress(cardbookRepository.strBundle.GetStringFromName("localDataDecryptionActivityRunning"), completeProcessCount, 2);
						resolve();
					};
					cardsGetAllRequest.onerror = (e) => {
						this.feedbackProgress(e, 100);
						cardbookRepository.cardbookDatabase.onerror(e);
						reject(e);
					};
				}).catch(e => {}),
				new Promise((resolve, reject) => {
					// this may fail if the DB is not initialized yet.
					var undoTransaction = db.transaction(["cardUndos"], "readonly");
					var undoStore = undoTransaction.objectStore("cardUndos");
					var undoGetAllRequest = undoStore.getAll();
					var decryptedUndos = [];
					undoGetAllRequest.onsuccess = async (e) => {
						const result = e.target.result;
						if (!result || result.length == 0) return;
						this.feedbackProgress(cardbookRepository.strBundle.GetStringFromName("undoItemDecryptionStarted"), 0);
						for (const undoItem of result) {
							if ("encrypted" in undoItem) {
								try {
									decryptedUndos.push(await cardbookEncryptor.decryptUndoItem(undoItem));
								}
								catch(e) {
									this.feedbackProgress(e, 100);
									cardbookIndexedDB.onDecryptionFailed();
									reject(e);
									return;
								}
							}
						}
						const updateTransaction = db.transaction(["cardUndos"], "readwrite");
						const store = updateTransaction.objectStore("cardUndos");
						let completeCount = 0;
						for (const undoItem of decryptedUndos) {
							const progress = completeCount / decryptedUndos.length;
							this.feedbackProgress(cardbookRepository.strBundle.formatStringFromName("undoItemDecryptionRunning", [completeCount + 1, decryptedUndos.length], 2), Math.floor(progress * 100));
							await new Promise((resolve, reject) => {
								var cursor = store.put(undoItem);
								cursor.onsuccess = resolve;
								cursor.onerror = reject;
							});
							completeCount++;
						}
						this.feedbackProgress("", 100);
						wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : " + decryptedUndos.length + " items in the undoDB are decrypted.");
						completeProcessCount++;
						process.setProgress(cardbookRepository.strBundle.formatStringFromName("localDataDecryptionActivityRunning"), completeProcessCount, 2);
						resolve();
					};
					undoGetAllRequest.onerror = (e) => {
						this.feedbackProgress(e, 100);
						cardbookRepository.cardbookActionsDatabase.onerror(e);
						reject(e);
					};
				}).catch(e => {})
			]);
			cardbookActions.finishProcess(process);
			cardbookActions.addEvent(cardbookRepository.strBundle.GetStringFromName("localDataDecryptionActivityEnded"), "editItem");
		},

		onMismatchedEncryptionStateDetected: function () {
			if (cardbookIndexedDB.encryptionEnabled) {
				cardbookIndexedDB.encryptAll();
			} else {
				cardbookIndexedDB.decryptAll();
			}
		},

		onDecryptionFailed: function () {
			wdw_cardbooklog.updateStatusProgressInformationWithDebug2("debug mode : Decryption failed due to missing or mismatched secret key. Starting auto recovery...");
			cardbookEncryptor.resetKey();
			cardbookIndexedDB.clearDB();
			cardbookIndexedDB.clearUndoDB();
		}

	};
};

