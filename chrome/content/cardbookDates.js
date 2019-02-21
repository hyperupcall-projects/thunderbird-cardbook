// supported formats :
// "YYYY-MM-DD"
// "YYYY.MM.DD"
// "YYYY/MM/DD"
// "DD-MM-YYYY"
// "DD.MM.YYYY"
// "DD/MM/YYYY"
// "MM-DD-YYYY"
// "MM.DD.YYYY"
// "MM/DD/YYYY"
// "YYYYMMDD"
// "DDMMYYYY"
// "MMDDYYYY"
if ("undefined" == typeof(cardbookDates)) {
	try {
		ChromeUtils.import("chrome://cardbook/content/cardbookRepository.js");
	}
	catch(e) {
		Components.utils.import("chrome://cardbook/content/cardbookRepository.js");
	}

	var cardbookDates = {
		
		getDateForCompare: function (aCard, aField) {
			try {
				var myFieldValue = aCard[aField];
				if (myFieldValue == "") {
					return new Date(Date.UTC('666', '6', '6'));
				} else {
					switch(myFieldValue.length) {
						// datetimes
						// the mozilla parser does not parse 20180904T161908Z or 20180904T161908
						case 15:
						case 16:
						case 17:
						case 18:
						case 19:
						case 20:
							myFieldValue = cardbookDates.getCorrectDatetime(myFieldValue);
							var myDate = new Date(Date.parse(myFieldValue));
							if (isNaN(myDate)) {
								return new Date(Date.UTC('666', '6', '6'));
							} else {
								return myDate;
							}
							break;

						// dates
						default:
							var dateFormat = cardbookPreferences.getDateFormat(aCard.dirPrefId);
							var myDate = cardbookDates.convertDateStringToDate(myFieldValue, dateFormat);
							if (myDate == "WRONGDATE") {
								return new Date(Date.UTC('666', '6', '6'));
							} else {
								return myDate;
							}
					}
				}
			}
			catch (e) {
				return new Date(Date.UTC('666', '6', '6'));
			}
		},

		getFormattedDateForCard: function (aCard, aField) {
			try {
				var myFieldValue = aCard[aField];
				if (myFieldValue == "") {
					return "";
				} else {
					switch(myFieldValue.length) {
						// datetimes
						// the mozilla parser does not parse 20180904T161908Z or 20180904T161908
						case 15:
						case 16:
						case 17:
						case 18:
						case 19:
						case 20:
							myFieldValue = cardbookDates.getCorrectDatetime(myFieldValue);
							return cardbookDates.getFormattedDateTimeForDateTimeString(myFieldValue, cardbookRepository.dateDisplayedFormat);
							break;

						// dates
						default:
							var dateFormat = cardbookPreferences.getDateFormat(aCard.dirPrefId);
							return cardbookDates.getFormattedDateForDateString(myFieldValue, dateFormat, cardbookRepository.dateDisplayedFormat);
					}
				}
			}
			catch (e) {
				return aCard[aField];
			}
		},

		getFormattedDateForDateString: function (aDateString, aSourceDateFormat, aTargetDateFormat) {
			try {
				var myDate = cardbookDates.convertDateStringToDate(aDateString, aSourceDateFormat);
				if (myDate == "WRONGDATE") {
					return aDateString;
				} else if (myDate.getFullYear() == "666") {
					if (Services.vc.compare(Services.appinfo.version, "57") >= 0) {
						if (Services.vc.compare(Services.appinfo.version, "59") >= 0) {
							if (aTargetDateFormat == "0") {
								var formatter = new Services.intl.DateTimeFormat(undefined, { month: "long", day: "numeric", timeZone: "UTC"});
							} else {
								var formatter = new Services.intl.DateTimeFormat(undefined, { month: "short", day: "numeric", timeZone: "UTC"});
							}
							return formatter.format(myDate);
						} else {
							if (aTargetDateFormat == "0") {
								var formatter = Services.intl.createDateTimeFormat(undefined, { month: "long", day: "numeric", timeZone: "UTC"});
							} else {
								var formatter = Services.intl.createDateTimeFormat(undefined, { month: "short", day: "numeric", timeZone: "UTC"});
							}
							return formatter.format(myDate);
						}
					} else {
						if (aDateString.startsWith("--") && aSourceDateFormat == "YYYYMMDD") {
							aDateString = aDateString.replace(/^--/, "");
						}
						return aDateString;
					}
				} else {
					if (Services.vc.compare(Services.appinfo.version, "57") >= 0) {
						if (Services.vc.compare(Services.appinfo.version, "59") >= 0) {
							if (aTargetDateFormat == "0") {
								var formatter = new Services.intl.DateTimeFormat(undefined, {dateStyle: "long", timeZone: "UTC"});
							} else {
								var formatter = new Services.intl.DateTimeFormat(undefined, {dateStyle: "short", timeZone: "UTC"});
							}
							return formatter.format(myDate);
						} else {
							if (aTargetDateFormat == "0") {
								var formatter = Services.intl.createDateTimeFormat(undefined, {dateStyle: "long", timeZone: "UTC"});
							} else {
								var formatter = Services.intl.createDateTimeFormat(undefined, {dateStyle: "short", timeZone: "UTC"});
							}
							return formatter.format(myDate);
						}
					} else {
						var myDateService = Components.classes["@mozilla.org/intl/scriptabledateformat;1"].getService(Components.interfaces.nsIScriptableDateFormat);
						if (aTargetDateFormat == "0") {
							return myDateService.FormatDate("", Components.interfaces.nsIScriptableDateFormat.dateFormatLong, myDate.getUTCFullYear(), myDate.getUTCMonth() + 1, myDate.getUTCDate());
						} else {
							return myDateService.FormatDate("", Components.interfaces.nsIScriptableDateFormat.dateFormatShort, myDate.getUTCFullYear(), myDate.getUTCMonth() + 1, myDate.getUTCDate());
						}
					}
				}
			}
			catch (e) {
				return aDateString;
			}
		},

		getFormattedDateTimeForDateTimeString: function (aDateTimeString, aTargetDateFormat) {
			try {
				var myDate = new Date(Date.parse(aDateTimeString));
				if (isNaN(myDate)) {
					return aDateTimeString;
				} else {
					if (Services.vc.compare(Services.appinfo.version, "57") >= 0) {
						if (Services.vc.compare(Services.appinfo.version, "59") >= 0) {
							if (aTargetDateFormat == "0") {
								var formatter = new Services.intl.DateTimeFormat(undefined, {dateStyle: "long", timeZone: "UTC"});
							} else {
								var formatter = new Services.intl.DateTimeFormat(undefined, {dateStyle: "short", timeZone: "UTC"});
							}
							return formatter.format(myDate);
						} else {
							if (aTargetDateFormat == "0") {
								var formatter = Services.intl.createDateTimeFormat(undefined, {dateStyle: "long", timeZone: "UTC"});
							} else {
								var formatter = Services.intl.createDateTimeFormat(undefined, {dateStyle: "short", timeZone: "UTC"});
							}
							return formatter.format(myDate);
						}
					} else {
						var myDateService = Components.classes["@mozilla.org/intl/scriptabledateformat;1"].getService(Components.interfaces.nsIScriptableDateFormat);
						if (aTargetDateFormat == "0") {
							return myDateService.FormatDate("", Components.interfaces.nsIScriptableDateFormat.dateFormatLong, myDate.getUTCFullYear(), myDate.getUTCMonth() + 1, myDate.getUTCDate());
						} else {
							return myDateService.FormatDate("", Components.interfaces.nsIScriptableDateFormat.dateFormatShort, myDate.getUTCFullYear(), myDate.getUTCMonth() + 1, myDate.getUTCDate());
						}
					}
				}
			}
			catch (e) {
				return aDateTimeString;
			}
		},

		getAge: function (aCard) {
			try {
				if (aCard.bday == "") {
					return "";
				} else {
					var dateFormat = cardbookRepository.getDateFormat(aCard.dirPrefId);
					var lDateOfBirth = cardbookDates.convertDateStringToDate(aCard.bday, dateFormat);
					if (lDateOfBirth == "WRONGDATE") {
						return "?";
					} else if (lDateOfBirth.getFullYear() == "666") {
						return "?";
					} else {
						var today = new Date();
						var age = today.getFullYear() - lDateOfBirth.getFullYear();
						var m = today.getMonth() - lDateOfBirth.getMonth();
						if (m < 0 || (m === 0 && today.getDate() < lDateOfBirth.getDate())) {
							age--;
						}
						return age.toString();
					}
				}
			}
			catch (e) {
				return "?";
			}
		},

		getCorrectDatetime: function (aValue) {
			// 20190208T000004
			// 20190208T000004Z
			if (aValue.length == 15 ||aValue.length == 16) {
				aValue = aValue.slice(0,4) + "-" + aValue.slice(4,6) + "-" + aValue.slice(6,11) + ":" + aValue.slice(11,13) + ":" + aValue.slice(13,15) + "Z";
			// 2019-02-08T000004
			} else if (aValue.length == 17 && aValue.includes("-")) {
				aValue = aValue.slice(0,4) + "-" + aValue.slice(5,7) + "-" + aValue.slice(8,13) + ":" + aValue.slice(13,15) + ":" + aValue.slice(15,17) + "Z";
			// 20190208T00:00:04
			} else if (aValue.length == 17 && aValue.includes(":")) {
				aValue = aValue.slice(0,4) + "-" + aValue.slice(4,6) + "-" + aValue.slice(6,17) + "Z";
			// 2019-02-08T000004Z
			} else if (aValue.length == 18 && aValue.includes("-")) {
				aValue = aValue.slice(0,4) + "-" + aValue.slice(5,7) + "-" + aValue.slice(8,13) + ":" + aValue.slice(13,15) + ":" + aValue.slice(15,17) + "Z";
			// 20190208T00:00:04Z
			} else if (aValue.length == 18 && aValue.includes(":")) {
				aValue = aValue.slice(0,4) + "-" + aValue.slice(4,6) + "-" + aValue.slice(6,17) + "Z";
			// 2019-02-08T00:00:04
			} else if (aValue.length == 19) {
				aValue = aValue + "Z";
			}
			// 2019-02-08T00:00:04Z
			return aValue;
		},

		getSeparator: function (aDateFormat) {
			switch(aDateFormat) {
				case "YYYY-MM-DD":
				case "DD-MM-YYYY":
				case "MM-DD-YYYY":
					var lSeparator = "-";
					break;
				case "YYYY.MM.DD":
				case "DD.MM.YYYY":
				case "MM.DD.YYYY":
					var lSeparator = ".";
					break;
				case "YYYY/MM/DD":
				case "DD/MM/YYYY":
				case "MM/DD/YYYY":
					var lSeparator = "/";
					break;
				default:
					var lSeparator = "";
			}
			return lSeparator;
		},

		convertDateStringToDate: function (aDateString, aDateFormat) {
			try {
				// datetimes
				// the mozilla parser does not parse 20180904T161908Z or 20180904T161908
				if (aDateString.length >= 15 && aDateString.length <= 20) {
					aDateString = cardbookDates.getCorrectDatetime(aDateString);
					var myDate = new Date(Date.parse(aDateString));
					if (isNaN(myDate)) {
						return "WRONGDATE";
					} else {
						return myDate;
					}
				}

				// dates
				// cleanup for partial dates
				if (aDateString.startsWith("--") && aDateFormat == "YYYYMMDD") {
					aDateString = aDateString.replace(/^--/, "");
				}
				var EmptyParamRegExp1 = new RegExp("[^(0-9\-\.\/)]", "ig");
				var aCleanDateString = aDateString.replace(EmptyParamRegExp1, "");
				if (aDateString != aCleanDateString) {
					return "WRONGDATE";
				}
				var lSeparator = cardbookDates.getSeparator(aDateFormat);
				var lReturn;
				var lFirstField;
				var lSecondField;
				var lThirdField;
				if (aDateString.length < 3) {
					lReturn = "WRONGDATE";
				} else if (lSeparator != "" && !aDateString.includes(lSeparator)) {
					lReturn = "WRONGDATE";
				} else if (lSeparator == "" && (aDateString.includes("-") || aDateString.includes(".") || aDateString.includes("/"))) {
					lReturn = "WRONGDATE";
				} else {
					switch(aDateFormat) {
						case "YYYY-MM-DD":
						case "YYYY.MM.DD":
						case "YYYY/MM/DD":
							if (aDateString.length > 10) {
								lReturn = "WRONGDATE";
							} else if (aDateString.split(lSeparator).length == 3) {
								var EmptyParamRegExp2 = new RegExp("^([^\-]*)\\" + lSeparator + "([^\-]*)\\" + lSeparator + "([^\-]*)", "ig");
								if (aDateString.replace(EmptyParamRegExp2, "$1")!=aDateString) {
									lFirstField = aDateString.replace(EmptyParamRegExp2, "$1");
									lFirstField = (lFirstField.length<2?'0':'') + lFirstField;
									lSecondField = aDateString.replace(EmptyParamRegExp2, "$2");
									lSecondField = (lSecondField.length<2?'0':'') + lSecondField;
									lThirdField = aDateString.replace(EmptyParamRegExp2, "$3");
									lThirdField = (lThirdField.length<2?'0':'') + lThirdField;
								}
								lReturn = new Date(Date.UTC(lFirstField, lSecondField-1, lThirdField));
							} else {
								var EmptyParamRegExp2 = new RegExp("^([^\-]*)\\" + lSeparator + "([^\-]*)", "ig");
								if (aDateString.replace(EmptyParamRegExp2, "$1")!=aDateString) {
									lFirstField = aDateString.replace(EmptyParamRegExp2, "$1");
									lFirstField = (lFirstField.length<2?'0':'') + lFirstField;
									lSecondField = aDateString.replace(EmptyParamRegExp2, "$2");
									lSecondField = (lSecondField.length<2?'0':'') + lSecondField;
								}
								lReturn = new Date(Date.UTC('666', lFirstField-1, lSecondField));
							}
							break;
						case "DD-MM-YYYY":
						case "DD.MM.YYYY":
						case "DD/MM/YYYY":
							if (aDateString.length > 10) {
								lReturn = "WRONGDATE";
							} else if (aDateString.split(lSeparator).length == 3) {
								var EmptyParamRegExp2 = new RegExp("^([^\.]*)\\" + lSeparator + "([^\.]*)\\" + lSeparator + "([^\.]*)", "ig");
								if (aDateString.replace(EmptyParamRegExp2, "$1")!=aDateString) {
									lFirstField = aDateString.replace(EmptyParamRegExp2, "$1");
									lFirstField = (lFirstField.length<2?'0':'') + lFirstField;
									lSecondField = aDateString.replace(EmptyParamRegExp2, "$2");
									lSecondField = (lSecondField.length<2?'0':'') + lSecondField;
									lThirdField = aDateString.replace(EmptyParamRegExp2, "$3");
									lThirdField = (lThirdField.length<2?'0':'') + lThirdField;
								}
								lReturn = new Date(Date.UTC(lThirdField, lSecondField-1, lFirstField));
							} else {
								var EmptyParamRegExp2 = new RegExp("^([^\.]*)\\" + lSeparator + "([^\.]*)", "ig");
								if (aDateString.replace(EmptyParamRegExp2, "$1")!=aDateString) {
									lFirstField = aDateString.replace(EmptyParamRegExp2, "$1");
									lFirstField = (lFirstField.length<2?'0':'') + lFirstField;
									lSecondField = aDateString.replace(EmptyParamRegExp2, "$2");
									lSecondField = (lSecondField.length<2?'0':'') + lSecondField;
								}
								lReturn = new Date(Date.UTC('666', lSecondField-1, lFirstField));
							}
							break;
						case "MM-DD-YYYY":
						case "MM.DD.YYYY":
						case "MM/DD/YYYY":
							if (aDateString.length > 10) {
								lReturn = "WRONGDATE";
							} else if (aDateString.split(lSeparator).length == 3) {
								var EmptyParamRegExp2 = new RegExp("^([^\/]*)\\" + lSeparator + "([^\/]*)\\" + lSeparator + "([^\/]*)", "ig");
								if (aDateString.replace(EmptyParamRegExp2, "$1")!=aDateString) {
									lFirstField = aDateString.replace(EmptyParamRegExp2, "$1");
									lFirstField = (lFirstField.length<2?'0':'') + lFirstField;
									lSecondField = aDateString.replace(EmptyParamRegExp2, "$2");
									lSecondField = (lSecondField.length<2?'0':'') + lSecondField;
									lThirdField = aDateString.replace(EmptyParamRegExp2, "$3");
									lThirdField = (lThirdField.length<2?'0':'') + lThirdField;
								}
								lReturn = new Date(Date.UTC(lThirdField, lFirstField-1, lSecondField));
							} else {
								var EmptyParamRegExp2 = new RegExp("^([^\/]*)\\" + lSeparator + "([^\/]*)", "ig");
								if (aDateString.replace(EmptyParamRegExp2, "$1")!=aDateString) {
									lFirstField = aDateString.replace(EmptyParamRegExp2, "$1");
									lFirstField = (lFirstField.length<2?'0':'') + lFirstField;
									lSecondField = aDateString.replace(EmptyParamRegExp2, "$2");
									lSecondField = (lSecondField.length<2?'0':'') + lSecondField;
								}
								lReturn = new Date(Date.UTC('666', lFirstField-1, lSecondField));
							}
							break;
						case "YYYYMMDD":
							if (aDateString.startsWith("--")) {
								aDateString = aDateString.replace(/^--/, "");
							}
							if (aDateString.length > 8) {
								lReturn = "WRONGDATE";
							} else if (aDateString.length == 8) {
								lFirstField = aDateString.substr(0, 4);
								lSecondField = aDateString.substr(4, 2);
								lThirdField = aDateString.substr(6, 2);
								lReturn = new Date(Date.UTC(lFirstField, lSecondField-1, lThirdField));
							} else if (aDateString.length == 4 || aDateString.length == 3) {
								lFirstField = aDateString.substr(0, 2);
								lSecondField = aDateString.substr(2, 2);
								lSecondField = (lSecondField.length<2?'0':'') + lSecondField;
								lReturn = new Date(Date.UTC('666', lFirstField-1, lSecondField));
							} else {
								lReturn = "WRONGDATE";
							}
							break;
						case "DDMMYYYY":
							if (aDateString.length > 8) {
								lReturn = "WRONGDATE";
							} else if (aDateString.length == 8) {
								lFirstField = aDateString.substr(0, 2);
								lSecondField = aDateString.substr(2, 2);
								lThirdField = aDateString.substr(4, 4);
								lReturn = new Date(Date.UTC(lThirdField, lSecondField-1, lFirstField));
							} else if (aDateString.length == 4 || aDateString.length == 3) {
								lFirstField = aDateString.substr(0, 2);
								lSecondField = aDateString.substr(2, 2);
								lSecondField = (lSecondField.length<2?'0':'') + lSecondField;
								lReturn = new Date(Date.UTC('666', lSecondField-1, lFirstField));
							} else {
								lReturn = "WRONGDATE";
							}
							break;
						case "MMDDYYYY":
							if (aDateString.length > 8) {
								lReturn = "WRONGDATE";
							} else if (aDateString.length == 8) {
								lFirstField = aDateString.substr(0, 2);
								lSecondField = aDateString.substr(2, 2);
								lThirdField = aDateString.substr(4, 4);
								lReturn = new Date(Date.UTC(lThirdField, lFirstField-1, lSecondField));
							} else if (aDateString.length == 4 || aDateString.length == 3) {
								lFirstField = aDateString.substr(0, 2);
								lSecondField = aDateString.substr(2, 2);
								lSecondField = (lSecondField.length<2?'0':'') + lSecondField;
								lReturn = new Date(Date.UTC('666', lFirstField-1, lSecondField));
							} else {
								lReturn = "WRONGDATE";
							}
							break;
						default:
							lReturn = "WRONGDATE";
					}
				}
				return lReturn;
			}
			catch (e) {
				return "WRONGDATE";
			}
		},

		convertDateStringToDateString: function (aDay, aMonth, aYear, aDateFormat) {
			if (! isNaN(aMonth) && aMonth.length == 1) {
				aMonth = "0" + aMonth;
			}
			if (! isNaN(aDay) && aDay.length == 1) {
				aDay = "0" + aDay;
			}
			if (aYear == "") {
				aYear = "666";
			}
			return cardbookDates.getFinalDateString(aDay, aMonth, aYear, aDateFormat);
		},

		convertDateToDateString: function (aDate, aDateFormat) {
			var lYear = aDate.getFullYear();
			var lMonth = aDate.getMonth() + 1;
			lMonth += "";
			if (lMonth.length == 1) {
				lMonth = "0"+lMonth;
			}
			var lDay = aDate.getDate();
			lDay += "";
			if (lDay.length == 1) {
				lDay = "0" + lDay;
			}
			return cardbookDates.getFinalDateString(lDay, lMonth, lYear, aDateFormat);
		},

		getFinalDateString: function (aDay, aMonth, aYear, aDateFormat) {
			var lSeparator = cardbookDates.getSeparator(aDateFormat);
			switch(aDateFormat) {
				case "YYYY-MM-DD":
				case "YYYY.MM.DD":
				case "YYYY/MM/DD":
					if (aYear == "666") {
						return aMonth + lSeparator + aDay;
					} else {
						return aYear + lSeparator + aMonth + lSeparator + aDay;
					}
					break;
				case "DD-MM-YYYY":
				case "DD.MM.YYYY":
				case "DD/MM/YYYY":
					if (aYear == "666") {
						return aDay + lSeparator + aMonth;
					} else {
						return aDay + lSeparator + aMonth + lSeparator + aYear;
					}
					break;
				break;
				case "MM-DD-YYYY":
				case "MM.DD.YYYY":
				case "MM/DD/YYYY":
					if (aYear == "666") {
						return aMonth + lSeparator + aDay;
					} else {
						return aMonth + lSeparator + aDay + lSeparator + aYear;
					}
					break;
				case "YYYYMMDD":
					if (aYear == "666") {
						return "--" + aMonth + aDay;
					} else {
						return aYear + aMonth + aDay;
					}
					break;
				case "DDMMYYYY":
					if (aYear == "666") {
						return aDay + aMonth;
					} else {
						return aDay + aMonth + aYear;
					}
					break;
				case "MMDDYYYY":
					if (aYear == "666") {
						return aMonth + aDay;
					} else {
						return aMonth + aDay + aYear;
					}
					break;
			}
		},

		convertCardDate: function (aCard, aDirPrefName, aSourceDateFormat, aTargetDateFormat) {
			var eventInNoteEventPrefix = cardbookRepository.strBundle.GetStringFromName("eventInNoteEventPrefix");
			var cardChanged = false;
			var myFieldList = ['bday' , 'anniversary', 'deathdate'];
			for (var j = 0; j < myFieldList.length; j++) {
				if (aCard[myFieldList[j]] && aCard[myFieldList[j]] != "") {
					var myFieldValue = aCard[myFieldList[j]];
					var isDate = cardbookDates.convertDateStringToDate(myFieldValue, aSourceDateFormat);
					if (isDate != "WRONGDATE") {
						var myFieldValueDate = cardbookDates.convertDateStringToDate(myFieldValue, aSourceDateFormat);
						aCard[myFieldList[j]] = cardbookDates.convertDateToDateString(myFieldValueDate, aTargetDateFormat);
						var cardChanged = true;
					} else {
						cardbookUtils.formatStringForOutput("dateEntry1Wrong", [aDirPrefName, aCard.fn, myFieldValue, aSourceDateFormat], "Warning");
					}
				}
			}
			var notesChanged = false;
			if (aCard.note != "") {
				var lNotesLine = aCard.note.split("\n");
				var newNotes = [];
				for (var a = 0; a < lNotesLine.length; a++) {
					// compatibility when not localized
					var EmptyParamRegExp1 = new RegExp("^Birthday:([^:]*):([^:]*)([:]*)(.*)", "ig");
					if (lNotesLine[a].replace(EmptyParamRegExp1, "$1")!=lNotesLine[a]) {
						var lNotesName = lNotesLine[a].replace(EmptyParamRegExp1, "$1").replace(/^\s+|\s+$/g,"");
						if (lNotesLine[a].replace(EmptyParamRegExp1, "$2")!=lNotesLine[a]) {
							var lNotesDateFound = lNotesLine[a].replace(EmptyParamRegExp1, "$2").replace(/^\s+|\s+$/g,"");
							var isDate = cardbookDates.convertDateStringToDate(lNotesDateFound, aSourceDateFormat);
							if (isDate != "WRONGDATE") {
								newNotes.push(eventInNoteEventPrefix + ":" + lNotesName + ":" + cardbookDates.convertDateToDateString(isDate, aTargetDateFormat));
								var notesChanged = true;
							} else {
								cardbookUtils.formatStringForOutput("dateEntry1Wrong", [aDirPrefName, aCard.fn, lNotesDateFound, aSourceDateFormat], "Warning");
								newNotes.push(lNotesLine[a]);
							}
						} else {
							newNotes.push(lNotesLine[a]);
						}
					} else {
						// now localized
						var EmptyParamRegExp1 = new RegExp("^" + eventInNoteEventPrefix + ":([^:]*):([^:]*)([:]*)(.*)", "ig");
						if (lNotesLine[a].replace(EmptyParamRegExp1, "$1")!=lNotesLine[a]) {
							var lNotesName = lNotesLine[a].replace(EmptyParamRegExp1, "$1").replace(/^\s+|\s+$/g,"");
							if (lNotesLine[a].replace(EmptyParamRegExp1, "$2")!=lNotesLine[a]) {
								var lNotesDateFound = lNotesLine[a].replace(EmptyParamRegExp1, "$2").replace(/^\s+|\s+$/g,"");
								var isDate = cardbookDates.convertDateStringToDate(lNotesDateFound, aSourceDateFormat);
								if (isDate != "WRONGDATE") {
									newNotes.push(eventInNoteEventPrefix + ":" + lNotesName + ":" + cardbookDates.convertDateToDateString(isDate, aTargetDateFormat));
									var notesChanged = true;
								} else {
									cardbookUtils.formatStringForOutput("dateEntry1Wrong", [aDirPrefName, aCard.fn, lNotesDateFound, aSourceDateFormat], "Warning");
									newNotes.push(lNotesLine[a]);
								}
							} else {
								newNotes.push(lNotesLine[a]);
							}
						} else {
							newNotes.push(lNotesLine[a]);
						}
					}
					if (notesChanged) {
						aCard.note = newNotes.join("\n");
					}
				}
			}
			var othersChanged = false;
			var newOthers = [];
			for (var i = 0; i < aCard.others.length; i++) {
				var localDelim1 = aCard.others[i].indexOf(":",0);
				if (localDelim1 >= 0) {
					var vCardDataArrayHeader = aCard.others[i].substr(0, localDelim1).trim();
					var vCardDataArrayTrailer = aCard.others[i].substr(localDelim1+1, aCard.others[i].length).trim();
					if (vCardDataArrayHeader.endsWith(".X-ABDATE")) {
						var isDate = cardbookDates.convertDateStringToDate(vCardDataArrayTrailer, aSourceDateFormat);
						if (isDate != "WRONGDATE") {
							newOthers.push(vCardDataArrayHeader + ":" + cardbookDates.convertDateToDateString(isDate, aTargetDateFormat));
							var othersChanged = true;
						} else {
							cardbookUtils.formatStringForOutput("dateEntry1Wrong", [aDirPrefName, aCard.fn, vCardDataArrayTrailer, aSourceDateFormat], "Warning");
							newOthers.push(aCard.others[i]);
						}
					} else {
						newOthers.push(aCard.others[i]);
					}
				}
			}
			if (othersChanged) {
				aCard.others = JSON.parse(JSON.stringify(newOthers));
			}

			if (cardChanged || notesChanged || othersChanged) {
				return true;
			} else {
				return false;
			}
		}

	};

	var loader = Services.scriptloader;
	loader.loadSubScript("chrome://cardbook/content/cardbookCardParser.js");
};
