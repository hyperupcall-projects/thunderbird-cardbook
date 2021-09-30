var cardbookTabMonitor = {
	monitorName: "cardbook",
	onTabTitleChanged: function() {},
	onTabOpened: function(aTab) {
		// the currentset is lost by the overlay loader
		var currentSet = cardbookRepository.cardbookPreferences.getStringPref("extensions.cardbook.cardbookToolbar.currentset");
		var toolbar = document.getElementById("cardbook-toolbar");
		var toolbox = document.getElementById("cardbook-toolbox");
		if (currentSet) {
			toolbar.currentSet = currentSet;
		}
		var mode = cardbookRepository.cardbookPreferences.getStringPref("extensions.cardbook.cardbookToolbar.mode").split("::");
		if (mode[0]) {
			toolbar.setAttribute("mode", mode[0]);
			toolbox.setAttribute("mode", mode[0]);
		}
		if (mode[1]) {
			toolbar.setAttribute("labelalign", mode[1]);
			toolbox.setAttribute("labelalign", mode[1]);
		}
		document.getElementById("cardbookTabPanel").removeAttribute("collapsed");
		wdw_cardbook.loadFirstWindow();
	},
	onTabClosing: function(aTab) {
		document.getElementById("cardbookTabPanel").setAttribute("collapsed", "true");
		if (aTab.mode.name == "cardbook") {
			if (document.getElementById("cardboookModeBroadcasterTab")) {
				document.getElementById("cardboookModeBroadcasterTab").setAttribute("mode", "mail");
			}
			document.getElementById("unreadMessageCount").hidden=false;
		}
	},
	onTabPersist: function() {},
	onTabRestored: function() {},
	onTabSwitched: function(aNewTab, aOldTab) {
		if (aNewTab.mode.name == "cardbook") {
			if (document.getElementById("cardboookModeBroadcasterTab")) {
				document.getElementById("cardboookModeBroadcasterTab").setAttribute("mode", "cardbook");
			}
			document.getElementById("totalMessageCount").setAttribute("tooltiptext", cardbookRepository.extension.localeData.localizeMessage("statusProgressInformationTooltip"));
			document.getElementById("cardbookTabPanel").removeAttribute("collapsed");
		} else {
			if (document.getElementById("cardboookModeBroadcasterTab")) {
				document.getElementById("cardboookModeBroadcasterTab").setAttribute("mode", "mail");
			}
			document.getElementById("totalMessageCount").removeAttribute("tooltiptext");
			document.getElementById("unreadMessageCount").hidden=false;
			if (document.getElementById("cardbookTabPanel")) {
				document.getElementById("cardbookTabPanel").setAttribute("collapsed", "true");
			}
		}
	}
};

var cardbookTabType = {
	name: "cardbook",
	panelId: "cardbookTabPanel",
	modes: {
		cardbook: {
			type: "cardbookTab",
			maxTabs: 1,
			openTab: function(aTab, aArgs) {
				aTab.title = aArgs["title"];
				ovl_cardbookLayout.orientPanes();
			},

			showTab: function(aTab) {
			},

			closeTab: function(aTab) {
				cardBookWindowPrefObserver.unregister();
				cardBookWindowObserver.unregister();
			},
			
			persistTab: function(aTab) {
				let tabmail = document.getElementById("tabmail");
				return {
					background: (aTab != tabmail.currentTabInfo)
					};
			},
			
			restoreTab: function(aTabmail, aState) {
				aState.title = cardbookRepository.extension.localeData.localizeMessage("cardbookTitle");
				aTabmail.openTab('cardbook', aState);
			},
			
			onTitleChanged: function(aTab) {
				aTab.title = cardbookRepository.extension.localeData.localizeMessage("cardbookTitle");
			},
			
			supportsCommand: function supportsCommand(aCommand, aTab) {
				switch (aCommand) {
					case "cmd_toggleMessagePane":
					case "cmd_viewClassicMailLayout":
					case "cmd_viewVerticalMailLayout":
					case "cmd_printSetup":
					case "cmd_print":
					case "cmd_printpreview":
					case "cmd_selectAll":
					case "cmd_copy":
					case "cmd_cut":
					case "cmd_paste":
					case "cmd_delete":
					case "cmd_find":
					case "cmd_findAgain":
					case "cmd_showQuickFilterBar":
					case "cmd_undo":
					case "cmd_redo":
						return true;
					default:
						return false;
				}
			},
			
			isCommandEnabled: function isCommandEnabled(aCommand, aTab) {
				switch (aCommand) {
					case "cmd_toggleMessagePane":
					case "cmd_viewClassicMailLayout":
					case "cmd_viewVerticalMailLayout":
					case "cmd_printSetup":
					case "cmd_print":
					case "cmd_printpreview":
					case "cmd_selectAll":
					case "cmd_copy":
					case "cmd_cut":
					case "cmd_paste":
					case "cmd_delete":
					case "cmd_find":
					case "cmd_findAgain":
					case "cmd_showQuickFilterBar":
					case "cmd_undo":
					case "cmd_redo":
						return true;
					default:
						return false;
				}
			},
			
			doCommand: function doCommand(aCommand, aTab) {
				switch (aCommand) {
					case "cmd_toggleMessagePane":
						ovl_cardbookLayout.changeResizePanes('viewABContact');
						break;
					case "cmd_viewClassicMailLayout":
					case "cmd_viewVerticalMailLayout":
						ovl_cardbookLayout.changeOrientPanes(aCommand);
						break;
					case "cmd_printSetup":
						PrintUtils.showPageSetup();
						break;
					case "cmd_print":
					case "cmd_printpreview":
						wdw_cardbook.print();
						break;
					case "cmd_selectAll":
						wdw_cardbook.selectAllKey();
						break;
					case "cmd_copy":
						wdw_cardbook.copyKey();
						break;
					case "cmd_cut":
						wdw_cardbook.cutKey();
						break;
					case "cmd_paste":
						wdw_cardbook.pasteKey();
						break;
					case "cmd_delete":
						wdw_cardbook.deleteKey();
						break;
					case "cmd_find":
					case "cmd_findAgain":
					case "cmd_showQuickFilterBar":
						wdw_cardbook.findKey();
						break;
					case "cmd_undo":
						cardbookActions.undo();
						break;
					case "cmd_redo":
						cardbookActions.redo();
						break;
				}
			},

			onEvent: function(aEvent, aTab) {}
		}
	},

	saveTabState: function(aTab) {
	}
};
	
var ovl_cardbook = {
	origFunctions: {},

	openLogEdition: function () {
		if (cardbookWindowUtils.getBroadcasterOnCardBook()) {
			var windowsList = Services.wm.getEnumerator("CardBook:logEditionWindow");
			var found = false;
			while (windowsList.hasMoreElements()) {
				var myWindow = windowsList.getNext();
				myWindow.focus();
				found = true;
				break;
			}
			if (!found) {
				var myWindow = Services.wm.getMostRecentWindow("mail:3pane").openDialog("chrome://cardbook/content/wdw_logEdition.xhtml", "", cardbookRepository.windowParams);
			}
		}
	},

	reloadCardBookQFB: function () {
		if (cardbookRepository.cardbookPreferences.getBoolPref("extensions.cardbook.exclusive")) {
			if (document.getElementById('qfb-inaddrbook')) {
				document.getElementById('qfb-inaddrbook').hidden = true;
			}
		} else {
			if (document.getElementById('qfb-inaddrbook')) {
				document.getElementById('qfb-inaddrbook').hidden = false;
			}
		}
		if (document.getElementById("quick-filter-bar-cardbook-bar") && !document.getElementById("quick-filter-bar-cardbook-bar").collapsed) {
			try {
				QuickFilterBarMuxer.updateSearch();
			} catch (e) {}
		}
	},

	overrideToolbarMenu: function() {
		var menus = [ 'toolbar-context-menu', 'menu_Toolbars' ];
		for (var i in menus) {
			if (document.getElementById(menus[i])) {
				var myMenu = document.getElementById(menus[i]);
				myMenu.removeEventListener('popupshowing', arguments.callee, true);
				myMenu.addEventListener("popupshowing", function(event) {
					if (cardbookWindowUtils.getBroadcasterOnCardBook()) {
						onViewToolbarsPopupShowing(event, ["navigation-toolbox", "cardbook-toolbox"]);
					} else {
						// does not exist with messengercompose
						if ("undefined" !== typeof(onToolbarsPopupShowingForTabType)) {
							onToolbarsPopupShowingForTabType(event);
						}
					}
				});
			}
		}
	},

	load: function() {
		let tabmail = document.getElementById('tabmail');
		if (tabmail) {
			tabmail.registerTabType(cardbookTabType);
			tabmail.registerTabMonitor(cardbookTabMonitor);
		}

		var firstRun = cardbookRepository.cardbookPreferences.getBoolPref("extensions.cardbook.firstRun");
		if (firstRun) {
			wdw_cardbook.addAddressbook("first");
			cardbookRepository.cardbookPreferences.setBoolPref("extensions.cardbook.firstRun", false);
		}

		if (document.getElementById("addressBook")) {
			document.getElementById("addressBook").removeAttribute("key");
		}
		if (document.getElementById("appmenu_addressBook")) {
			document.getElementById("appmenu_addressBook").removeAttribute("key");
		}
		if (document.getElementById("key_addressbook")) {
			document.getElementById("key_addressbook").setAttribute("key", "");
		}

		ovl_cardbook.overrideToolbarMenu();

		if (document.getElementById("totalMessageCount")) {
			document.getElementById("totalMessageCount").addEventListener("click", ovl_cardbook.openLogEdition, true);
		}
	},

	unload: function() {
		// quickfilter
		QuickFilterManager.killFilter("cardbook");
	
		// observers
		cardBookObserver.unregister();
		myFormatObserver.unregister();

		// functions
		window.QuickFilterBarMuxer._bindUI = ovl_cardbook.origFunctions._bindUI;

		setupEmailAddressPopup = ovl_cardbookMailContacts.origFunctions.setupEmailAddressPopup;
		UpdateEmailNodeDetails = ovl_cardbookMailContacts.origFunctions.UpdateEmailNodeDetails;
		onClickEmailStar = ovl_cardbookMailContacts.origFunctions.onClickEmailStar;
		fillMailContextMenu = ovl_cardbookMailContacts.origFunctions.fillMailContextMenu;

		DisplayNameUtils.formatDisplayName = ovl_formatEmailCorrespondents.origFunctions.formatDisplayName;

		InitViewLayoutStyleMenu = ovl_cardbookLayout.origFunctions.InitViewLayoutStyleMenu;
		InitEditMessagesMenu = ovl_cardbookLayout.origFunctions.InitEditMessagesMenu;

		onShowSaveAttachmentMenuMultiple = ovl_attachments.origFunctions.onShowSaveAttachmentMenuMultiple;
		onShowSaveAttachmentMenuSingle = ovl_attachments.origFunctions.onShowSaveAttachmentMenuSingle;
		goUpdateAttachmentCommands = ovl_attachments.origFunctions.goUpdateAttachmentCommands;
		onShowAttachmentItemContextMenu = ovl_attachments.origFunctions.onShowAttachmentItemContextMenu;

		// closing tabs
		let tabmail = document.getElementById("tabmail");
		let cardbookMode = tabmail.tabModes.cardbook;
		if (cardbookMode.tabs.length == 1) {
			tabmail.closeTab(cardbookMode.tabs[0]);
		}
		for (let i = tabmail.tabModes.contentTab.tabs.length - 1; i >= 0; i--) {
			if (tabmail.tabModes.contentTab.tabs[i].title == cardbookRepository.extension.localeData.localizeMessage("cardbookPrefTitle") + " (" + cardbookRepository.addonVersion + ")") {
				tabmail.closeTab(tabmail.tabModes.contentTab.tabs[i]);
			}
		}
		// unregistering
		if (tabmail) {
			tabmail.unregisterTabType(cardbookTabType);
			tabmail.unregisterTabMonitor(cardbookTabMonitor);
		}
	},

	open: function() {
		var tabmail = document.getElementById("tabmail");
		if (!tabmail) {
			// Try opening new tabs in an existing 3pane window
			let mail3PaneWindow = Services.wm.getMostRecentWindow("mail:3pane");
			if (mail3PaneWindow) {
				tabmail = mail3PaneWindow.document.getElementById("tabmail");
				mail3PaneWindow.focus();
			}
		}
		tabmail.openTab('cardbook', {title: cardbookRepository.extension.localeData.localizeMessage("cardbookTitle")});
	}
};

// for displaying the quick filter cardbook button
// window.QuickFilterBarMuxer._bindUI
(function() {
	// Keep a reference to the original function.
	ovl_cardbook.origFunctions._bindUI = window.QuickFilterBarMuxer._bindUI;

	// Override a function.
	window.QuickFilterBarMuxer._bindUI = function() {
		for (let filterDef of QuickFilterManager.filterDefs) {
			if (filterDef.name != "cardbook") {
				continue;
			}
			let domNode = document.getElementById(filterDef.domId);
			// the loop let binding does not latch, at least in 1.9.2
			let latchedFilterDef = filterDef;
	
			let handler;
			console.debug(filterDef)
			if (!("onCommand" in filterDef)) {
				handler = function(aEvent) {
					try {
					let postValue = domNode.checked ? true : null;
					window.QuickFilterBarMuxer.activeFilterer.setFilterValue(
						latchedFilterDef.name,
						postValue
					);
					window.QuickFilterBarMuxer.deferredUpdateSearch();
					} catch (ex) {
					Cu.reportError(ex);
					}
				};
			} else {
				handler = function(aEvent) {
					let filterValues = window.QuickFilterBarMuxer.activeFilterer.filterValues;
					let preValue =
					latchedFilterDef.name in filterValues
						? filterValues[latchedFilterDef.name]
						: null;
					let [postValue, update] = latchedFilterDef.onCommand(
					preValue,
					domNode,
					aEvent,
					document
					);
					window.QuickFilterBarMuxer.activeFilterer.setFilterValue(
					latchedFilterDef.name,
					postValue,
					!update
					);
					if (update) {
						window.QuickFilterBarMuxer.deferredUpdateSearch();
					}
				};
			}
			domNode.addEventListener("command", handler);
	
			if ("domBindExtra" in filterDef) {
				filterDef.domBindExtra(document, this, domNode);
			}	
		}
	};
})();

