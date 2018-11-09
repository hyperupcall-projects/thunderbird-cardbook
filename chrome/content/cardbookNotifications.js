if ("undefined" == typeof(cardbookNotifications)) {
	var cardbookNotifications = {
		
		setNotification: function(aNotificationBoxId, aReasonCode, aValueArray, aPriority) {
			var notificationBox = document.getElementById(aNotificationBoxId);
			if (aReasonCode == "OK") {
				notificationBox.removeAllNotifications();
			} else {
				var aNotificationCode = aReasonCode;
				if (aValueArray && aValueArray.length > 0) {
					aNotificationCode = aNotificationCode + aValueArray.join(" ");
				}
				var existingBox = notificationBox.getNotificationWithValue(aNotificationCode);
				if (!existingBox) {
					notificationBox.removeAllNotifications();
					var strBundle = document.getElementById("cardbook-strings");
					if (aValueArray && aValueArray.length > 0) {
						var myReason = strBundle.getFormattedString(aReasonCode, aValueArray);
					} else {
						var myReason = strBundle.getString(aReasonCode);
					}
					if (aPriority) {
						var myPriority = notificationBox[aPriority];
					} else {
						var myPriority = notificationBox.PRIORITY_WARNING_MEDIUM;
					}
					notificationBox.appendNotification(myReason, aNotificationCode, null, myPriority, null);
					notificationBox.getNotificationWithValue(aNotificationCode).setAttribute("hideclose", "true");
				}
			}
		}

	};
};
