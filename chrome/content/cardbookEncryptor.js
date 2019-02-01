if ("undefined" == typeof(cardbookEncryptor)) {
	try {
		ChromeUtils.import("chrome://cardbook/content/cardbookRepository.js");
	}
	catch(e) {
		Components.utils.import("chrome://cardbook/content/cardbookRepository.js");
	}

	var cardbookEncryptor = {

		encryptCard: async function (aCard) {
			return {
				cbid:      aCard.cbid,
				cacheuri:  aCard.cacheuri,
				encrypted: await this.encryptString(JSON.stringify(aCard))
			};
		},

		decryptCard: async function (aCard) {
			var decryptedCard = JSON.parse(await this.decryptString(aCard.encrypted));
			return decryptedCard;
		},

		encryptUndoItem: async function (aItem) {
			return {
				undoId:    aItem.undoId,
				encrypted: await this.encryptString(JSON.stringify(aItem))
			};
		},

		decryptUndoItem: async function (aItem) {
			return JSON.parse(await this.decryptString(aItem.encrypted));
		},


		encryptString: async function (aInput) {
			var data = (new TextEncoder()).encode(aInput);
			var encryptedData = await this.encrypt(data);
			return Array.from(new Uint8Array(encryptedData), function (aChar) {
				return String.fromCharCode(aChar);
			}).join("");
		},

		decryptString: async function (aEncrypted) {
			var data = Uint8Array.from(aEncrypted.split(""), function (aChar) {
				return aChar.charCodeAt(0);
			});
			var decryptedData = await this.decrypt(data);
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
				this.localizeLogin();
			}
		},

		resetKey: async function () {
			var key = await this.generateKey();
			var exportedKey = await this.crypto.subtle.exportKey("jwk", key);
			this.storeKey(JSON.stringify(exportedKey));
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
					return this.crypto.subtle.importKey(
						"jwk",
						JSON.parse(login.password),
						{ name: "AES-CTR" },
						false,
						["encrypt", "decrypt"]
					);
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
