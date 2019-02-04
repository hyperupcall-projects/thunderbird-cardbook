if ("undefined" == typeof(cardbookEncryptor)) {
	try {
		ChromeUtils.import("chrome://cardbook/content/cardbookRepository.js");
		ChromeUtils.import("resource://gre/modules/Services.jsm");
	}
	catch(e) {
		Components.utils.import("chrome://cardbook/content/cardbookRepository.js");
		Components.utils.import("resource://gre/modules/Services.jsm");
	}

	if ("undefined" == typeof(cardbookPreferences)) {
		Services.scriptloader.loadSubScript("chrome://cardbook/content/preferences/cardbookPreferences.js");
	}

	var cardbookEncryptor = {
		IV_PREFIX_SIZE: 8,
		IV_COUNTER_SIZE: 8,

		encryptCard: async function (aCard) {
			var [encrypted, iv] = await this.encryptString(JSON.stringify(aCard));
			return {
				cbid:      aCard.cbid,
				cacheuri:  aCard.cacheuri,
				encrypted,
				iv
			};
		},

		decryptCard: async function (aCard) {
			var decryptedCard = JSON.parse(await this.decryptString(aCard.encrypted, aCard.iv));
			return decryptedCard;
		},

		encryptUndoItem: async function (aItem) {
			var [encrypted, iv] = await this.encryptString(JSON.stringify(aItem));
			return {
				undoId:    aItem.undoId,
				encrypted,
				iv
			};
		},

		decryptUndoItem: async function (aItem) {
			return JSON.parse(await this.decryptString(aItem.encrypted, aItem.iv));
		},


		encryptString: async function (aInput) {
			var data = (new TextEncoder()).encode(aInput);
			var [encryptedData, iv] = await this.encrypt(data);
			return [
				Array.from(new Uint8Array(encryptedData), function (aChar) {
					return String.fromCharCode(aChar);
				}).join(""),
				iv
			];
		},

		decryptString: async function (aEncrypted, aIv) {
			var data = Uint8Array.from(aEncrypted.split(""), function (aChar) {
				return aChar.charCodeAt(0);
			});
			var decryptedData = await this.decrypt(data, aIv);
			return (new TextDecoder()).decode(new Uint8Array(decryptedData));
		},

		get crypto() {
			if ("undefined" !== typeof(crypto)) {
				return crypto;
			}
			try {
				ChromeUtils.import("resource://gre/modules/Services.jsm");
			}
			catch(e) {
				Components.utils.import("resource://gre/modules/Services.jsm");
			}
			return Services.wm.getMostRecentWindow("mail:3pane").crypto;
		},

		init: async function () {
			var key = await this.getStoredKey();
			if (!key) {
				this.resetKey();
			} else {
				this.loadCount();
				this.localizeLogin();
			}
		},

		resetKey: async function () {
			var key = await this.generateKey();
			var exportedKey = await this.crypto.subtle.exportKey("jwk", key);
			var iv = this.crypto.getRandomValues(new Uint8Array(this.IV_PREFIX_SIZE));
			this.counter = new Uint8Array(this.IV_COUNTER_SIZE);
			this.saveCount();
			this.storeKey(JSON.stringify({ key: exportedKey, iv: Array.from(iv) }));
		},

		getStoredLogin: function () {
			try {
				var foundLogins = Services.logins.findLogins({}, "cardbook", null, "");
				if (foundLogins.length > 0) {
					return foundLogins[0];
				}
			}
			catch(e) {}
			return null;
		},

		getStoredKey: async function () {
			try {
				var login = this.getStoredLogin();
				if (login) {
					var key = JSON.parse(login.password);
					var iv = Uint8Array.from(key.iv);
					key = await this.crypto.subtle.importKey(
						"jwk",
						key.key,
						{ name: "AES-GCM" },
						false,
						["encrypt", "decrypt"]
					);
					return { key, iv };
				}
			}
			catch(e) {}
			return null;
		},

		storeKey: function (key) {
			var newLogin = Components.classes["@mozilla.org/login-manager/loginInfo;1"].createInstance(Components.interfaces.nsILoginInfo);
			newLogin.init("cardbook", null, cardbookRepository.strBundle.GetStringFromName("keyDescription"), "", key, "", "");
			var modified = false;
			try {
				var foundLogin = this.getStoredLogin();
				if (foundLogin) {
					Services.logins.modifyLogin(foundLogin, newLogin);
					modified = true;
				}
			}
			catch(e) {}
			if (!modified) {
				Services.logins.addLogin(newLogin);
			}
		},

		localizeLogin: function () {
			var correctLogins = Services.logins.findLogins({}, "cardbook", null, cardbookRepository.strBundle.GetStringFromName("keyDescription"));
			if (correctLogins.length > 0) {
				return;
			}
			var uncorrectLogins = Services.logins.findLogins({}, "cardbook", null, "");
			if (uncorrectLogins.length == 0) {
				return;
			} else {
				var baseLogin = uncorrectLogins[0];
			}
			var newLogin = Components.classes["@mozilla.org/login-manager/loginInfo;1"].createInstance(Components.interfaces.nsILoginInfo);
			newLogin.init(baseLogin.hostname, null, cardbookRepository.strBundle.GetStringFromName("keyDescription"), "", baseLogin.password, "", "");
			Services.logins.modifyLogin(baseLogin, newLogin);
		},

		generateKey: async function () {
			return this.crypto.subtle.generateKey(
				{
					name:   "AES-GCM",
					length: 256
				},
				true,
				["encrypt", "decrypt"]
			);
		},

		generateIV: function (aIvA, aIvB) {
			if (!aIvB) {
				aIvB = this.incrementCount();
				this.saveCount();
			}
			return Uint8Array.from([...aIvA, ...aIvB]);
		},

		incrementCount: function () {
			let increment = slot => {
				if (slot >= this.counter.length)
					return true;
				let result = ++this.counter[slot];
				if (result <= 255) {
					return false;
				}
				this.counter[slot] = +0;
				return increment(slot + 1);
			}
			let overflow = increment(0);
			if (overflow)
				this.counter.fill(0);
			return this.counter;
		},

		saveCount: function() {
			cardbookPreferences.setStringPref("extensions.cardbook.localDataEncryption.counter", JSON.stringify(Array.from(this.counter)));
		},

		loadCount: function() {
			var counter = cardbookPreferences.getStringPref("extensions.cardbook.localDataEncryption.counter", "");
			if (counter) {
				try {
					counter = JSON.parse(counter);
					if (Array.isArray(counter)) {
						this.counter = Uint8Array.from(counter);
						return;
					}
				}
				catch(e) {
				}
			}
			this.counter = new Uint8Array(this.IV_COUNTER_SIZE);
		},

		encrypt: async function (aInput) {
			var key = await this.getStoredKey();
			if (!key) throw new Error("failed to get secret key for encryption");
			var algorithm, iv;
			var iv = this.generateIV(key.iv);
			var encrypted = await this.crypto.subtle.encrypt(
				{
					name: "AES-GCM",
					iv
				},
				key.key,
				aInput
			);
			return [encrypted, Array.from(iv.slice(8, 16))];
		},

		decrypt: async function (aEncrypted, aIv) {
			var key = await this.getStoredKey();
			if (!key) throw new Error("failed to get secret key for decryption");
			try {
				return this.crypto.subtle.decrypt(
					{
						name: "AES-GCM",
						iv:   this.generateIV(key.iv, aIv)
					},
					key.key,
					aEncrypted
				);
			}
			catch(e) {
				throw new Error("mismatched secret key: you need to clear all encrypted local data.");
			}
		}
	};
	cardbookEncryptor.init();
};
