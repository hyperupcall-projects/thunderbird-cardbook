var EXPORTED_SYMBOLS = ["cardbookEncryptor"];

try {
	ChromeUtils.import("chrome://cardbook/content/preferences/cardbookPreferences.js");
}
catch(e) {
	Components.utils.import("chrome://cardbook/content/preferences/cardbookPreferences.js");
}

var cardbookEncryptor = {

	get enabled() {
		return cardbookPreferences.getBoolPref('extensions.cardbook.localDataEncryption.enabled', true);
	},

	encryptCard: function (aCard) {
		if (!this.enabled)
			return aCard;
		return {
			cbid:      aCard.cbid,
			cacheuri:  aCard.cacheuri,
			deleted:   aCard.deleted,
			encrypted: JSON.stringify(aCard)
		};
	},

	decryptCard: function (aCard) {
		if (!aCard.encrypted)
			return aCard;
		var decryptedCard = JSON.parse(aCard.encrypted);
		decryptedCard.deleted = aCard.deleted;
		return decryptedCard;
	},

	init: async function () {
		var key = cardbookPreferences.getStringPref('extensions.cardbook.localDataEncryption.secretKey', null);
		if (key) {
			try {
				this.key = await crypto.subtle.importKey(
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
			var exportedKey = await crypto.subtle.exportKey('jwk', this.key);
			cardbookPreferences.setStringPref('extensions.cardbook.localDataEncryption.secretKey', JSON.stringify(exportedKey));
		}
	},

	generateKey: async function () {
		return crypto.subtle.generateKey(
			{
				name:   'AES-CTR',
				length: 256
			},
			true,
			['encrypt', 'decrypt']
		);
	},

	stringToBytesArray: function (aString) {
		return new Uint8Array(Array.prototype.map.call(aString, function (aCharacter) {
			return aCharacter.charCodeAt(0);
		}));
	},
	bytesArrayToString: function (aBytes) {
		return Array.prototype.map.call(aBytes, function (aByte) {
			return String.fromCharCode(aByte);
		}).join('');
	},

	encrypt: async function (aInput) {
		var data = this.stringToBytesArray(unescape(encodeURIComponent(aInput)));
		var encryptedData = await crypto.subtle.encrypt(
			{
				name:    'AES-CTR',
				counter: new Uint8Array(16),
				length:  128
			},
			this.key,
			data
		);
		return this.bytesArrayToString(new Uint8Array(encryptedData));
	},

	decrypt: async function (aEncrypted) {
		var data = this.stringToBytesArray(aEncrypted);
		var decryptedData = await crypto.subtle.decrypt(
			{
				name:    'AES-CTR',
				counter: new Uint8Array(16),
				length:  128
			},
			this.key,
			data
		);
		return decodeURIComponent(escape(this.bytesArrayToString(new Uint8Array(decryptedData))));
	}

};
cardbookEncryptor.init();
