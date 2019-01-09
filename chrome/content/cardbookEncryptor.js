if ("undefined" == typeof(cardbookEncryptor)) {
	var cardbookEncryptor = {

		encryptCard: async function (aCard) {
			if (!this.enabled)
				return aCard;
			return {
				cbid:      aCard.cbid,
				cacheuri:  aCard.cacheuri,
				deleted:   aCard.deleted,
				encrypted: await this.encryptString(JSON.stringify(aCard))
			};
		},

		decryptCard: async function (aCard) {
			if (!aCard.encrypted || !this.enabled)
				return aCard;
			var decryptedCard = JSON.parse(await this.decryptString(aCard.encrypted));
			decryptedCard.deleted = aCard.deleted;
			return decryptedCard;
		},

		encryptUndoItem: async function (aItem) {
			if (!this.enabled)
				return aItem;
			return {
				undoId:    aItem.undoId,
				encrypted: await this.encryptString(JSON.stringify(aItem))
			};
		},

		decryptUndoItem: async function (aItem) {
			if (!aItem.encrypted || !this.enabled)
				return aItem;
			return JSON.parse(await this.decryptString(aItem.encrypted));
		},


		encryptString: async function(aInput) {
			var data = (new TextEncoder()).encode(aInput);
			var encryptedData = await this.encrypt(data);
			return Array.from(new Uint8Array(encryptedData), function (aChar) {
				return String.fromCharCode(aChar);
			}).join("");
		},

		decryptString: async function(aEncrypted) {
			var data = Uint8Array.from(aEncrypted.split(""), function (aChar) {
				return aChar.charCodeAt(0);
			});
			var decryptedData = await this.decrypt(data);
			return (new TextDecoder()).decode(new Uint8Array(decryptedData));
		},


		get enabled() {
			return cardbookPreferences.getBoolPref("extensions.cardbook.localDataEncryption.enabled", false);
		},

		get crypto() {
			if ("undefined" !== typeof(crypto))
				return crypto;
			try {
				ChromeUtils.import("resource://gre/modules/Services.jsm");
			}
			catch(e) {
				Components.utils.import("resource://gre/modules/Services.jsm");
			}
			return Services.wm.getMostRecentWindow(null).crypto;
		},

		init: async function () {
			var key = await this.getStoredKey();
			if (!key) {
				var key = await this.generateKey();
				var exportedKey = await this.crypto.subtle.exportKey("jwk", key);
				this.storeKey(JSON.stringify(exportedKey));
			}
		},

		getStoredLogin: function() {
			try {
				var foundLogins = Services.logins.findLogins({}, "cardbook", null, "Local DB Encryption");
				if (foundLogins.length > 0) return foundLogins[0];
			}
			catch(e) {
			}
			return null;
		},

		getStoredKey: async function() {
			try {
				var login = this.getStoredLogin();
				if (login) {
					return this.crypto.subtle.importKey(
						"jwk",
						JSON.parse(login.password),
						{ name: "AES-CTR" },
						false,
						["encrypt", "decrypt"]
					);
				}
			}
			catch(e) {
			}
			return null;
		},

		storeKey: function(key) {
			var newLogin = Components.classes["@mozilla.org/login-manager/loginInfo;1"]
							.createInstance(Components.interfaces.nsILoginInfo);
			newLogin.init("cardbook", null, "Local DB Encryption", "", key, "", "");
			var modified = false;
			try {
				var foundLogin = this.getStoredLogin();
				if (foundLogin) {
					Services.logins.modifyLogin(foundLogin, newLogin);
					modified = true;
				}
			}
			catch(e) {
			}
			if (!modified) Services.logins.addLogin(newLogin);
		},

		generateKey: async function () {
			return this.crypto.subtle.generateKey(
				{
					name:   "AES-CTR",
					length: 256
				},
				true,
				["encrypt", "decrypt"]
			);
		},

		encrypt: async function (aInput) {
			var key = await this.getStoredKey();
			if (!key) throw new Error("failed to get secret key for encryption");
			return this.crypto.subtle.encrypt(
				{
					name:    "AES-CTR",
					counter: new Uint8Array(16),
					length:  128
				},
				key,
				aInput
			);
		},

		decrypt: async function (aEncrypted) {
			var key = await this.getStoredKey();
			if (!key) throw new Error("failed to get secret key for decryption");
			try {
				return this.crypto.subtle.decrypt(
					{
						name:    "AES-CTR",
						counter: new Uint8Array(16),
						length:  128
					},
					key,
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

