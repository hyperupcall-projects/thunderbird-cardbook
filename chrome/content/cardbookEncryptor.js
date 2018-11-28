if ("undefined" == typeof(cardbookEncryptor)) {
	var cardbookEncryptor = {

		get enabled() {
			return cardbookPreferences.getBoolPref('extensions.cardbook.localDataEncryption.enabled', true);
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

		encryptCard: async function (aCard) {
			if (!this.enabled)
				return aCard;
			return {
				cbid:      aCard.cbid,
				cacheuri:  aCard.cacheuri,
				deleted:   aCard.deleted,
				encrypted: await this.encrypt(JSON.stringify(aCard))
			};
		},

		decryptCard: async function (aCard) {
			if (!aCard.encrypted || !this.enabled)
				return aCard;
			var decryptedCard = JSON.parse(await this.decrypt(aCard.encrypted));
			decryptedCard.deleted = aCard.deleted;
			return decryptedCard;
		},

		init: async function () {
			var key = cardbookPreferences.getStringPref('extensions.cardbook.localDataEncryption.secretKey', null);
			if (key) {
				try {
					this.key = await this.crypto.subtle.importKey(
						'jwk',
						JSON.parse(key),
						{ name: 'AES-CTR' },
						false,
						['encrypt', 'decrypt']
					);
				}
				catch(e) {
				}
			}
			if (!this.key) {
				this.key = await this.generateKey();
				var exportedKey = await this.crypto.subtle.exportKey('jwk', this.key);
				cardbookPreferences.setStringPref('extensions.cardbook.localDataEncryption.secretKey', JSON.stringify(exportedKey));
			}
		},

		generateKey: async function () {
			return this.crypto.subtle.generateKey(
				{
					name:   'AES-CTR',
					length: 256
				},
				true,
				['encrypt', 'decrypt']
			);
		},

		encrypt: async function (aInput) {
			var data = (new TextEncoder()).encode(aInput);
			var encryptedData = await this.crypto.subtle.encrypt(
				{
					name:    'AES-CTR',
					counter: new Uint8Array(16),
					length:  128
				},
				this.key,
				data
			);
			return btoa(Array.from(new Uint8Array(encryptedData), function (aChar) {
				return String.fromCharCode(aChar);
			}).join(''));
		},

		decrypt: async function (aEncrypted) {
			var data = Uint8Array.from(atob(aEncrypted).split(''), function (aChar) {
				return aChar.charCodeAt(0);
			});
			var decryptedData = await this.crypto.subtle.decrypt(
				{
					name:    'AES-CTR',
					counter: new Uint8Array(16),
					length:  128
				},
				this.key,
				data
			);
			return (new TextDecoder()).decode(new Uint8Array(decryptedData));
		}

	};
	cardbookEncryptor.init();
};

