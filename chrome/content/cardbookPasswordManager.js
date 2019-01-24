if ("undefined" == typeof(cardbookPasswordManager)) {
	try {
		ChromeUtils.import("resource://gre/modules/Services.jsm");
		ChromeUtils.import("chrome://cardbook/content/cardbookRepository.js");
	}
	catch(e) {
		Components.utils.import("resource://gre/modules/Services.jsm");
		Components.utils.import("chrome://cardbook/content/cardbookRepository.js");
	}

	var cardbookPasswordManager = {

		oauthPrefix : "chrome://cardbook/oauth",
		
		getRootUrl: function (aUrl) {
			try {
				var urlArray1 = aUrl.split("://");
				var urlArray2 = urlArray1[1].split("/");
				if (urlArray1[0] != "http" && urlArray1[0] != "https") {
					return "";
				}
				return urlArray1[0] + "://" + urlArray2[0];
			}
			catch (e) {
				return "";
			}
		},
		
		getNotNullPassword: function (aUsername, aPrefId) {
			var myUrl = cardbookPreferences.getUrl(aPrefId);
			var result = cardbookPasswordManager.getPassword(aUsername, myUrl);
			if (result == "") {
				var myTitle = cardbookRepository.strBundle.GetStringFromName("wdw_passwordMissingTitle");
				var commonStrBundle = Services.strings.createBundle("chrome://global/locale/commonDialogs.properties");
				var myText = commonStrBundle.formatStringFromName("EnterPasswordFor", [aUsername, myUrl], 2);
				var myPassword = {value: ""};
				var check = {value: true};
				var prompter = Services.ww.getNewPrompter(null);
				if (prompter.promptPassword(myTitle, myText, myPassword, null, check)) {
					cardbookPasswordManager.removeAccount(aUsername, myUrl);
					cardbookPasswordManager.addAccount(aUsername, myUrl, myPassword.value);
					return myPassword.value;
				}
			}
			return result;
		},
		
		getChangedPassword: function (aUsername, aPrefId) {
			var myUrl = cardbookPreferences.getUrl(aPrefId);
			var myTitle = cardbookRepository.strBundle.GetStringFromName("wdw_passwordWrongTitle");
			var commonStrBundle = Services.strings.createBundle("chrome://global/locale/commonDialogs.properties");
			var myText = commonStrBundle.formatStringFromName("EnterPasswordFor", [aUsername, myUrl], 2);
			var myPassword = {value: ""};
			var check = {value: true};
			var prompter = Services.ww.getNewPrompter(null);
			if (prompter.promptPassword(myTitle, myText, myPassword, null, check)) {
				cardbookPasswordManager.removeAccount(aUsername, myUrl);
				cardbookPasswordManager.addAccount(aUsername, myUrl, myPassword.value);
				return myPassword.value;
			}
			return "";
		},
		
		getPassword: function (aUsername, aUrl) {
			if (aUrl.startsWith(cardbookRepository.cardbookOAuthData.GOOGLE.ROOT_API) || aUrl.startsWith(cardbookRepository.cardbookOAuthData.YAHOO.ROOT_API)) {
				var logins = Services.logins.findLogins({}, this.oauthPrefix, "User Refresh Token", null);
			} else {
				var logins = Services.logins.findLogins({}, cardbookPasswordManager.getRootUrl(aUrl), "User login", null);
			}
			for (var i = 0; i < logins.length; i++) {
				if (logins[i].username == aUsername) {
					return logins[i].password;
				}
			}
			return "";
		},
		
		addAccount: function (aUsername, aUrl, aPassword) {
			var nsLoginInfo = new Components.Constructor("@mozilla.org/login-manager/loginInfo;1", Components.interfaces.nsILoginInfo, "init");
			if (aUrl != null && aUrl !== undefined && aUrl != "") {
				var login_info = new nsLoginInfo(cardbookPasswordManager.getRootUrl(aUrl), "User login", null, aUsername, aPassword, "", "");
			} else {
				// google and yahoo cases
				var login_info = new nsLoginInfo(this.oauthPrefix, "User Refresh Token", null, aUsername, aPassword, "", "");
			}
			Services.logins.addLogin(login_info);
			return true;
		},
		
		removeAccount: function (aUsername, aUrl) {
			if (aUrl != null && aUrl !== undefined && aUrl != "") {
				var logins = Services.logins.findLogins({}, cardbookPasswordManager.getRootUrl(aUrl), "User login", null);
			} else {
				// google and yahoo cases
				var logins = Services.logins.findLogins({}, this.oauthPrefix, "User Refresh Token", null);
			}
			for (var i = 0; i < logins.length; i++) {
				if (logins[i].username == aUsername) {
					Services.logins.removeLogin(logins[i]);
					return true;
				}
			}
			return false;
		}
		
	};

	var loader = Services.scriptloader;
	loader.loadSubScript("chrome://cardbook/content/preferences/cardbookPreferences.js");
};
