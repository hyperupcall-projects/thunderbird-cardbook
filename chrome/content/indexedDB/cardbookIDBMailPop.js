var { Services } = ChromeUtils.import("resource://gre/modules/Services.jsm");
// var { cardbookRepository } = ChromeUtils.import("chrome://cardbook/content/cardbookRepository.js");

var cardbookIDBMailPop = {
	cardbookMailPopDatabaseVersion: "1",
	cardbookMailPopDatabaseName: "CardBookMailPop",
	doUpgrade: false,

	// first step for getting the mail popularities
	openMailPopDB: function() {
		// generic output when errors on DB
		cardbookRepository.cardbookMailPopDatabase.onerror = function(e) {
			cardbookRepository.cardbookLog.updateStatusProgressInformation("Mail popularity Database error : " + e.value, "Error");
		};

		var request = indexedDB.open(cardbookIDBMailPop.cardbookMailPopDatabaseName, cardbookIDBMailPop.cardbookMailPopDatabaseVersion);
	
		// when version changes
		// It's an assumed choice not to have the email as the key of the indexedDB DB
		// in order not to provide unencrypted emails in an encrypted DB
		request.onupgradeneeded = function(e) {
			var db = e.target.result;
			e.target.transaction.onerror = cardbookRepository.cardbookMailPopDatabase.onerror;
			if (e.oldVersion < 1) {
				if (db.objectStoreNames.contains("mailPop")) {
					db.deleteObjectStore("mailPop");
				}
				let store = db.createObjectStore("mailPop", {keyPath: "mailPopId", autoIncrement: true});
				cardbookIDBMailPop.doUpgrade = true;
			}
		};

		// when success, call the observer for starting the load cache and maybe the sync
		request.onsuccess = function(e) {
			cardbookRepository.cardbookMailPopDatabase.db = e.target.result;
			if (cardbookIDBMailPop.doUpgrade) {
				let cacheDir = cardbookRepository.getLocalDirectory();
				cacheDir.append(cardbookRepository.cardbookMailPopularityFile);
				let promise = OS.File.read(cacheDir.path);
				promise = promise.then(
					function onSuccess(array) {
						let decoder = new TextDecoder();
						let content = decoder.decode(array);
						let re = /[\n\u0085\u2028\u2029]|\r\n?/;
						let fileContentArray = content.split(re);
						for (let line of fileContentArray) {
							let lineArray = line.split(":");
							let email = lineArray[0];
							let count = lineArray[1];
							if (email && count) {
								cardbookRepository.cardbookMailPopularityIndex[email] = count;
								cardbookIDBMailPop.addMailPop( {email: email, count: count} );
							}
						}
					},
					function onError() {
					}
				);
				cardbookIDBMailPop.doUpgrade = false;
			}
			cardbookRepository.cardbookUtils.notifyObservers("mailPopDBOpen");
		};
		
		// when error, call the observer for starting the load cache and maybe the sync
		request.onerror = function(e) {
			cardbookRepository.cardbookUtils.notifyObservers("mailPopDBOpen");
			cardbookRepository.cardbookMailPopDatabase.onerror(e);
		};
	},


	// check if the mail popularity is in a wrong encryption state
	// then decrypt the mail popularity if possible
	checkMailPop: async function(aMailPop) {
		try {
			var stateMismatched = cardbookIndexedDB.encryptionEnabled != 'encrypted' in aMailPop;
			var versionMismatched = aMailPop.encryptionVersion && aMailPop.encryptionVersion != cardbookEncryptor.VERSION;
			if (stateMismatched || versionMismatched) {
				if ('encrypted' in aMailPop) {
					aMailPop = await cardbookEncryptor.decryptMailPop(aMailPop);
				}
				cardbookIDBMailPop.addMailPop(aMailPop);
			} else {
				if ('encrypted' in aMailPop) {
					aMailPop = await cardbookEncryptor.decryptMailPop(aMailPop);
				}
			}
			return aMailPop;
		}
		catch(e) {
			cardbookRepository.cardbookLog.updateStatusProgressInformation("debug mode : Decryption failed e : " + e, "Error");
			throw new Error("failed to decrypt the mail popularity : " + e);
		}
	},

	updateMailPop: async function(aEmail, aCount) {
			console.log("test start aEmail : " + aEmail.toSource());
			if (aCount !== undefined) {
				console.log("test start aCount : " + aCount.toSource());
			}
		aEmail = aEmail.toLowerCase();
		var db = cardbookRepository.cardbookMailPopDatabase.db;
		var transaction = db.transaction(["mailPop"], "readonly");
		var store = transaction.objectStore("mailPop");
		var cursorRequest = store.getAll();

		const handleMailPop = async mailPop => {
			console.log("test start handleMailPop mailPop : " + mailPop.toSource());
			if (aCount && aCount == mailPop.count) {
				console.log("test handleMailPop mailPopId et mailPop.count == aCount");
				return;
			}
			let newCount;
			if (aCount) {
				console.log("test handleMailPop mailPopId avec aCount");
				newCount = aCount;
				cardbookRepository.cardbookMailPopularityIndex[mailPop.email] = newCount;
				mailPop.count = newCount;
				console.log("test handleMailPop mailPopId avec aCount mailPop : " + mailPop.toSource());
				cardbookIDBMailPop.addMailPop(mailPop);
			} else if (aCount == 0) {
				console.log("test handleMailPop mailPopId avec aCount == 0");
				if (cardbookRepository.cardbookMailPopularityIndex[mailPop.email]) {
					delete cardbookRepository.cardbookMailPopularityIndex[mailPop.email];
				}
				cardbookIDBMailPop.removeMailPop(mailPop.email);
			} else {
				console.log("test handleMailPop mailPopId sans aCount");
				if (mailPop.count) {
					newCount = mailPop.count++;
				} else {
					newCount = 1;
				}
				console.log("test handleMailPop mailPopId sans aCount mailPop : " + mailPop.toSource());
				cardbookRepository.cardbookMailPopularityIndex[mailPop.email] = newCount;
				mailPop.count = newCount;
				cardbookIDBMailPop.addMailPop(mailPop);
			}
		};

		cursorRequest.onsuccess = async function(e) {
			var result = e.target.result;
			var found = false;
			if (result) {
				for (var mailPop of result) {
					if ('encrypted' in mailPop) {
						mailPop = await cardbookEncryptor.decryptMailPop(mailPop);
					}
					if (mailPop.email == aEmail) {
						handleMailPop(mailPop);
						found = true;
						break;
					};
				}
			}
			if (!found) {
				handleMailPop({email : aEmail});
			}
		};

		cursorRequest.onerror = function(e) {
			cardbookRepository.cardbookMailPopDatabase.onerror(e);
		};
	},

	// add or override the mail popularity to the cache
	addMailPop: async function(aMailPop, aMode) {
			console.log("test start addMailPop aMailPop : " + aMailPop.toSource());
		if (aMailPop.count == "0") {
			return
		}
		aMailPop.email = aMailPop.email.toLowerCase();
		var db = cardbookRepository.cardbookMailPopDatabase.db;
		if (!aMailPop.mailPopId) {
			var maxTransaction = db.transaction(["mailPop"], "readonly");
			var maxStore = maxTransaction.objectStore("mailPop");
			var maxRequest = await maxStore.openKeyCursor(null, 'prev');
			maxRequest.onsuccess = function(e) {
				if (maxRequest.result && maxRequest.result.key) {
					aMailPop.mailPopId = maxRequest.result.key + 1;
				} else {
					aMailPop.mailPopId = 1;
				}
				console.log("test addMailPop aMailPop.mailPopId : " + aMailPop.mailPopId.toSource());
			};
			maxRequest.onerror = function(e) {
				cardbookRepository.cardbookMailPopDatabase.onerror(e);
			};
		}

		var storedMailPop = cardbookIndexedDB.encryptionEnabled ? (await cardbookEncryptor.encryptMailPop(aMailPop)) : aMailPop;
		var transaction = db.transaction(["mailPop"], "readwrite");
		var store = transaction.objectStore("mailPop");
			console.log("test start addMailPop storedMailPop : " + storedMailPop.toSource());
		var cursorRequest = store.put(storedMailPop);

		cursorRequest.onsuccess = function(e) {
			if (cardbookIndexedDB.encryptionEnabled) {
				cardbookRepository.cardbookLog.updateStatusProgressInformationWithDebug2("debug mode : Mail popularity " + aMailPop.email + " written to encrypted MailPopDB");
			} else {
				cardbookRepository.cardbookLog.updateStatusProgressInformationWithDebug2("debug mode : Mail popularity " + aMailPop.email + " written to MailPopDB");
			}
			if (aMode) {
				cardbookActions.fetchCryptoActivity(aMode);
			}
		};

		cursorRequest.onerror = function(e) {
			cardbookRepository.cardbookMailPopDatabase.onerror(e);
		};
	},

	// delete the mail popularity
	removeMailPop: function(aEmail) {
		aEmail = aEmail.toLowerCase();
		console.log("test start removeMailPop aEmail : " + aEmail.toSource());
		var db = cardbookRepository.cardbookMailPopDatabase.db;
		var transaction = db.transaction(["mailPop"], "readwrite");
		var store = transaction.objectStore("mailPop");
		var cursorRequest = store.getAll();

		cursorRequest.onsuccess = async function(e) {
			var result = e.target.result;
			console.log("test start removeMailPop aEmail : " + aEmail.toSource());
			if (result) {
				for (var mailPop of result) {
					if (mailPop.email == aEmail) {
						console.log("test removeMailPop mail found");
						var cursorDelete = store.delete(mailPop.mailPopId);
						cursorDelete.onsuccess = async function(e) {
							console.log("test removeMailPop mail deleted");
							if (cardbookIndexedDB.encryptionEnabled) {
								cardbookRepository.cardbookLog.updateStatusProgressInformationWithDebug2("debug mode : Mail popularity " + aEmail + " deleted from encrypted MailPopDB");
							} else {
								cardbookRepository.cardbookLog.updateStatusProgressInformationWithDebug2("debug mode : Mail popularity " + aEmail + " deleted from MailPopDB");
							}
						};
						cursorDelete.onerror = function(e) {
							cardbookRepository.cardbookMailPopDatabase.onerror(e);
						};
						break;
					};
				}
			}
		};

		cursorRequest.onerror = cardbookRepository.cardbookMailPopDatabase.onerror;
	},

	// once the DB is open, this is the second step 
	loadMailPop: function() {
		console.log("test loadMailPop inside");
		var db = cardbookRepository.cardbookMailPopDatabase.db;
		var transaction = db.transaction(["mailPop"], "readonly");
		var store = transaction.objectStore("mailPop");
		var cursorRequest = store.getAll();
	
		const handleMailPop = async mailPop => {
			try {
				console.log("test0 loadMailPop mailPop : " + mailPop.toSource());
				mailPop = await openMailPopDB.checkMailPop(mailPop);
				console.log("test1 loadMailPop mailPop : " + mailPop.toSource());
			} catch(e) {}
			console.log("test loadMailPop mailPop : " + mailPop.toSource());
			if (mailPop.email && mailPop.count) {
				cardbookRepository.cardbookMailPopularityIndex[mailPop.email] = mailPop.count;
			}
		};

		cursorRequest.onsuccess = async function(e) {
			var result = e.target.result;
			if (result) {
				for (var mailPop of result) {
					handleMailPop(mailPop);
				}
			}
		};

		cursorRequest.onerror = function(e) {
			cardbookRepository.cardbookMailPopDatabase.onerror(e);
		};
	},

	// when all mail pop were loaded from the cache
	// tells that it is finished
	mailPopsComplete: function(aDirPrefId) {
		return;
	},
	
	encryptMailPops: async function() {
		var db = cardbookRepository.cardbookMailPopDatabase.db;
		var mailPopsTransaction = db.transaction(["mailPop"], "readonly");
		return cardbookIndexedDB.migrateItems(
			cardbookRepository.cardbookMailPopDatabase,
			mailPopsTransaction.objectStore("mailPop"),
			async mailPop => {
				try {
					cardbookIDBMailPop.addMailPop(mailPop, "encryption");
				}
				catch(e) {
					cardbookRepository.cardbookLog.updateStatusProgressInformation("debug mode : Encryption failed e : " + e, "Error");
				}
			},
			mailPop => !("encrypted" in mailPop),
			() => cardbookActions.finishCryptoActivityOK("encryption")
		);
	},

	decryptMailPops: async function() {
		var db = cardbookRepository.cardbookMailPopDatabase.db;
		var mailPopsTransaction = db.transaction(["mailPop"], "readonly");
		return cardbookIndexedDB.migrateItems(
			cardbookRepository.cardbookMailPopDatabase,
			mailPopsTransaction.objectStore("mailPop"),
			async mailPop => {
				try {
					mailPop = await cardbookEncryptor.decryptMailPop(mailPop);
					cardbookIDBMailPop.addMailPop(mailPop, "decryption");
				}
				catch(e) {
					cardbookActions.fetchCryptoActivity("decryption");
					cardbookRepository.cardbookLog.updateStatusProgressInformation("debug mode : Decryption failed e : " + e, "Error");
				}
			},
			mailPop => ("encrypted" in mailPop),
			() => cardbookActions.finishCryptoActivityOK("decryption")
		);
	},

	upgradeMailPops: async function() {
		var db = cardbookRepository.cardbookMailPopDatabase.db;
		var mailPopsTransaction = db.transaction(["mailPop"], "readonly");
		return cardbookIndexedDB.migrateItems(
			cardbookRepository.cardbookMailPopDatabase,
			mailPopsTransaction.objectStore("mailPop"),
			async mailPop => {
				try {
					mailPop = await cardbookEncryptor.decryptMailPop(mailPop);
					cardbookIDBMailPop.addMailPop(mailPop, "encryption");
				}
				catch(e) {
					cardbookActions.fetchCryptoActivity("encryption");
					cardbookRepository.cardbookLog.updateStatusProgressInformation("debug mode : Encryption failed e : " + e, "Error");
				}
			},
			mailPop => ("encrypted" in mailPop && mailPop.encryptionVersion != cardbookEncryptor.VERSION),
			() => cardbookActions.finishCryptoActivityOK("encryption")
		);
	}
};
