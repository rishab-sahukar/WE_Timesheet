sap.ui.define([
	"com/we/timesheet/controller/BaseController",
	"sap/ui/model/json/JSONModel",
	"com/we/timesheet/model/formatter",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/core/format/DateFormat",
	"sap/m/MessageToast",
	"sap/m/MessageBox",
	"sap/ui/core/routing/History",
	"sap/m/MessagePopover"
], function (BaseController, JSONModel, formatter, Filter, FilterOperator, DateFormat, MessageToast, MessageBox, History, MessagePopover) {
	"use strict";

	return BaseController.extend("com.we.timesheet.controller.WizardMain", {

		formatter: formatter,
		oStorage: null,
		arr: [],
		lastEndTime: null,
		firstStep: null,

		custFilter: null,
		billableFilter: null,
		sCust: null,
		ortModel: new JSONModel(),
		sElement: null,
		sProject: null,
		sHeader: null,

		lastUsed: new JSONModel(),

		flagOverlapping: false,
		flagedit: false,
		startTimes: [],
		endTimes: [],
		endMsTimes: [],

		timeFormatter: DateFormat.getTimeInstance({
			pattern: "PThh'H'mm'M'ss'S'"
		}),

		dateFormatter: DateFormat.getDateInstance({
			pattern: "yyyy-MM-dd"
		}),

		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.we.timesheet.view.WizardMain
		 */
		onInit: function () {
			//Initializing Local storage
			this.oStorage = jQuery.sap.storage(jQuery.sap.storage.Type.local);

			var component = sap.ui.component(sap.ui.core.Component.getOwnerIdFor(this.getView()));
			var router = component.getRouter();
			component.setModel(this.ortModel, "ortModel");
			component.setModel(this.lastUsed, "LastPSP");
			//Local common view model
			var placeHolder = new JSONModel({
				"dateWork": new Date(),
				"start": "",
				"end": "",
				"pause": 0,
				"desc": "",
				"psp": "",
				"locationID": "",
				"fkm": "",
				"fstu": "",
				"Tsatz": "",
				"absenceTime": "",
				"Nk": "",
				"customercombobox": "",
				"locationText": "",
				"externalrefde": ""
			});
			component.setModel(placeHolder, "placeHolder");

			//Local task model for work entry payload
			var taskModel = new JSONModel({
				"WorkDate": "",
				"WbsElement": "",
				"Ort": "",
				"StartTime": "",
				"EndTime": "",
				"Pause": "0",
				"Fstu": "0",
				"Fkm": "0",
				"Nk": "0",
				"Tsatz": "0",
				"Kzrz": "0",
				"ShortText": "",
				"ExtReference": ""
			});
			component.setModel(taskModel, "task");

			// set message model, registered for whole view
			var oView = this.getView();
			this._MessageManager = sap.ui.getCore().getMessageManager();
			this._MessageManager.registerObject(oView.byId("idDate"), true);
			this._MessageManager.registerObject(oView.byId("TP1"), true);
			this._MessageManager.registerObject(oView.byId("TP2"), true);
			this._MessageManager.registerObject(oView.byId("idBreak"), true);
			oView.setModel(this._MessageManager.getMessageModel(), "message");
			this.createMessagePopover();

			router.attachRoutePatternMatched(this._onRoutePatternMatched, this);
		},

		_onRoutePatternMatched: function (oEvent) {

			var oFreqOff = this.getView().byId("idOff");
			oFreqOff.addEventDelegate({
				onAfterRendering: function () {
					oFreqOff.$().find("input").attr("readonly", true);
				}
			});
			//clearing Ort Local Model
			if (this.getModel("ortModel")) {
				this.getModel("ortModel").setData(null);
			}
			//clearing placeHolder Local Model
			var data = this.getModel("placeHolder").getData();
			Object.getOwnPropertyNames(data).forEach(function (d) {
				data[d] = '';
			});
			this.getModel("placeHolder").setData(data);

			//always begin with 1st step
			this.getView().byId("idWizard").setCurrentStep(this.getView().byId("idFirst"));
			this.getView().byId("idFirst").setValidated(false);
			this.getView().byId("idThird").setValidated(false);
			this.getView().byId('idWizard').setFinishButtonText('Save');

			//setting up Local storage data
			var wbs = this.oStorage.get("lastUsedPSP");
			this.lastUsed.setData(wbs);

			this.getView().byId("idCustVal").setFilterFunction(function (sTerm, oItem) {
				// A case-insensitive 'string contains' filter
				return oItem.getText().match(new RegExp(sTerm, "i")) || oItem.getKey().match(new RegExp(sTerm, "i"));
			});

			this.getView().byId("pspList").setVisible(false);
			this.getView().byId("pspLastUsedList").setVisible(true);

			// var sDate = oEvent.getParameters().arguments.sDate;
			// Refactoring
			var sDate = this.getOwnerComponent().getModel("DateModel").getProperty("/selectedDate");
			if (sDate) {
				sDate = new Date(sDate);
				if (this.getModel("placeHolder")) {
					this.getModel("placeHolder").setProperty("/dateWork", sDate);
				}
			}
			if (!sDate) {
				if (this.getModel("placeHolder")) {
					sDate = new Date();
					this.getModel("placeHolder").setProperty("/dateWork", sDate);
				}
			}
			//setting Exist work entries display table - Date filter for selected date - added on 27.11 for v2
			this._setWorkEntriesFilter(sDate);

			this.custFilter = null;
			this.billableFilter = null;
			this.sCust = null;
			this.getView().byId("idCustVal").setSelectedKey("");
			if (this.getView().byId("pspList").getBinding("items")) {
				this.getView().byId("pspList").getBinding("items").aFilters = null;
			}
			this.getView().byId("pspList").getModel().refresh(true);
			this.getView().byId("pspList").removeSelections(true);
			this.getView().byId("pspLastUsedList").removeSelections(true);

			//Resetting office panel
			this.locationTakeover = false;
			this.selFkm = null;
			this.selFstu = null;
			this.getView().byId("idTravelSegmentButton").setSelectedKey("no");
			this.getView().byId("idReadings").setVisible(false);
			this.getView().byId("idLocSegmentedButton").setSelectedKey("idBtnHome");
			this.getView().byId("idPanelPlace").setVisible(false);
			this.getView().byId("idAbsenceTime").setInitialFocusedDateValue(new Date(0 + (new Date().getTimezoneOffset() * 60000)));

			this.getView().byId("TP1").setValueState("None");
			this.getView().byId("TP2").setValueState("None");
			this.getView().byId("idBreak").setValueState("None");
			this.getView().byId("idDescr").setValueState("None");

			if (this._MessageManager) {
				this._MessageManager.removeAllMessages();
			}
			this.getView().byId("TP2").setInitialFocusedDateValue(null);
			this.flagOverlapping = false;
			this.startTimes = [];
			this.endTimes = [];

			var router = sap.ui.core.UIComponent.getRouterFor(this);
			if (router.getHashChanger().hash.split('/')[0] === 'wizardEdit') {
				this._onEditWorkEntry();
			} else if (router.getHashChanger().hash.split('/')[0] === 'wizardClone') {
				//re-setting break duration to 0
				this.getView().byId("idBreak").setValue(0);
				this._onCloneWorkEntry();
			} else {
				this.fetchOverlapping(sDate);
				//this.setFocusedStartTime(); calling in fetchOverlapping

				//re-setting break duration to 0
				this.getView().byId("idBreak").setValue(0);
			}

		},

		setFocusedStartTime: function () {
			if (this.endMsTimes.length) {
				var maxIndex = this.endMsTimes.length - 1;
				var maxEndTime = this.formatter.jsTimeFormat(this.endMsTimes[maxIndex]);
				this.getView().byId("TP1").setInitialFocusedDateValue(maxEndTime);
			}
		},

		/****************************************** Wizard 1st screen ****************************************************/

		onSelectingCustomer: function (oEvent) {
			this.getView().byId("idFirst").setValidated(false);
			this.getView().byId("pspLastUsedList").setVisible(false);
			var aCustFilter = [];
			this.sCust = this.getView().byId("idCustVal").getSelectedKey();
			this.custFilter = new Filter("WbsElementRoot", FilterOperator.EQ, this.sCust);
			if (this.sCust !== null) {
				aCustFilter.push(this.custFilter);
				var oList = this.getView().byId("pspList");
				var oItems = oList.getBinding("items");
				oItems.filter(aCustFilter);
				this.getView().byId("pspList").setVisible(true);
			} else {
				var bCompact = !!this.getView().$().closest(".sapUiSizeCompact").length;
				MessageBox.error(
					"Please select Customer/Project Header", {
						styleClass: bCompact ? "sapUiSizeCompact" : ""
					}
				);
			}
		},

		_getProjectData: function (WbsElement) {
			var pspProjectFilter = new Filter("WbsElement", FilterOperator.EQ, WbsElement);
			this.getModel().read("/ProjectSet", {
				filters: [pspProjectFilter],
				success: function (oData) {
					var sProjectData = oData.results;
					var i;
					for (i = 0; i < sProjectData.length; i++) {
						sProjectData = sProjectData[i];
					}
					var extRefpsp = sProjectData.ExternalRefRequired;
					this.getModel("placeHolder").setProperty("/extValidation", extRefpsp);
					if (extRefpsp === true) {
						this.getView().byId("idExtRefLabel").setVisible(true);
						this.getView().byId("idExtRef").setVisible(true);
						////On Edit functionality the update button to work dynamically.
						if (this.flagedit) {
							var extrefdes = this.getView().byId("idExtRef").getValue().replaceAll(/[^a-zA-Z0-9]/g, "");
							if (extrefdes !== "") {
								this.getView().byId("idThird").setValidated(true);
							} else {
								this.getView().byId("idThird").setValidated(false);
							}
						}
					} else {
						this.getView().byId("idExtRefLabel").setVisible(false);
						this.getView().byId("idExtRef").setVisible(false);
					}
				}.bind(this),
				error: function (oData) {
					console.log("Error reading Project entity");
				}
			});
		},

		onSelectPSP: function (oEvent) {
			if (!this.locationTakeover) {
				this.getModel("placeHolder").setProperty("/locationID", "");
				this.getModel("placeHolder").setProperty("/fkm", "");
				this.getModel("placeHolder").setProperty("/fstu", "");
				this.getModel("placeHolder").setProperty("/locationText", "");
				this.byId("idTravelSegmentButton").setSelectedKey("no");
				this.byId("idReadings").setVisible(false);
			}
			this.getView().byId("idWizard").validateStep(this.getView().byId("idFirst"));

			var sItem = oEvent.getParameter("listItem");
			var sData = sItem.getBindingContext("ProjectModel").getProperty(sItem.getBindingContext("ProjectModel").sPath);
			this.sElement = sData.WbsElement;
			this.sProject = sData.ProjDesc;
			this.sHeader = sData.WbsElementRoot;
			this.getModel("placeHolder").setProperty("/psp", sData.WbsElement);
			this._getProjectData(this.sElement);
			var pspOrtFilter = new Filter("WbsElementRoot", FilterOperator.EQ, this.sHeader);
			this.getModel().read("/UsageOrtSet", {
				filters: [pspOrtFilter],
				success: function (oData) {
					//finding unique Freq used Locations - 05.01
					var uniqueLocations = oData.results.filter(function (value, index, self) {
						return index === self.findIndex(function (t) {
							return (t.OrtId === value.OrtId && t.OrtText === value.OrtText);
						});
					});

					this.ortModel.setData(uniqueLocations);
					//For Takeover Location data flow - clearing Last Location values
					if (this.locationTakeover) {
						setTimeout(function () {
							if (this.getModel("placeHolder").getProperty("/locationText")) {
								this.byId("idOff").setValue(this.getModel("placeHolder").getProperty("/locationText"));
							}
						}.bind(this), 3000);
					}
				}.bind(this),
				error: function (oData) {
					console.log("Error reading UsageOrt entity");
				}
			});
		},

		onSelectLastPSP: function (oEvent) {
			if (!this.locationTakeover) {
				this.getModel("placeHolder").setProperty("/locationID", "");
				this.getModel("placeHolder").setProperty("/fkm", "");
				this.getModel("placeHolder").setProperty("/fstu", "");
				this.getModel("placeHolder").setProperty("/locationText", "");
				this.byId("idTravelSegmentButton").setSelectedKey("no");
				this.byId("idReadings").setVisible(false);
			}
			this.getView().byId("idWizard").validateStep(this.getView().byId("idFirst"));
			var component = sap.ui.component(sap.ui.core.Component.getOwnerIdFor(this.getView()));
			var sItem = oEvent.getParameter("listItem");
			var sData = sItem.getBindingContext("LastPSP").getProperty(sItem.getBindingContext("LastPSP").sPath);
			//var selData = selItem.oBindingContexts.LastPSP.oModel.getProperty(selItem.oBindingContexts.LastPSP.sPath);
			this.sElement = sData.elem;
			this.sProject = sData.project;
			this.sHeader = sData.header;
			this.getModel("placeHolder").setProperty("/psp", sData.elem);
			this._getProjectData(this.sElement);

			var pspOrtFilter = new Filter("WbsElementRoot", FilterOperator.EQ, sData.header);
			this.getModel().read("/UsageOrtSet", {
				filters: [pspOrtFilter],
				success: function (oData) {
					//finding unique Freq used Locations - 05.01
					var uniqueLocations = oData.results.filter(function (value, index, self) {
						return index === self.findIndex(function (t) {
							return (t.OrtId === value.OrtId && t.OrtText === value.OrtText);
						});
					});

					this.ortModel.setData(uniqueLocations);
					component.setModel(this.ortModel, "ortModel");
					//For Takeover Location data flow - clearing Last Location values
					if (this.locationTakeover) {
						setTimeout(function () {
							if (this.getModel("placeHolder").getProperty("/locationText")) {
								this.byId("idOff").setValue(this.getModel("placeHolder").getProperty("/locationText"));
							}
						}.bind(this), 3000);
					}
				}.bind(this),
				error: function (oData) {
					console.log("Error reading UsageOrt entity");
				}
			});
		},

		/****************************************** Wizard 2nd screen ****************************************************/

		onChangePlace: function (oEvent) {
			var selBtn = oEvent.getParameter('item').getKey();
			if (selBtn === "idBtnOffice") {
				this.getView().byId("idPanelPlace").setVisible(true);
				this.getView().byId("idSecond").setValidated(false);
			} else if (selBtn === "idBtnHome") {
				this.getView().byId("idTravelSegmentButton").setSelectedKey("no");
				this.getView().byId("idReadings").setVisible(false);
				this.getModel("placeHolder").setProperty("/locationID", "");
				this.getModel("placeHolder").setProperty("/fkm", "");
				this.getModel("placeHolder").setProperty("/fstu", "");
				this.getModel("placeHolder").setProperty("/Tsatz", "");
				this.getModel("placeHolder").setProperty("/absenceTime", "");
				this.getModel("placeHolder").setProperty("/locationText", "");
				this.getView().byId("idPanelPlace").setVisible(false);
				//validating the step 2 if Location is Home
				this.getView().byId("idSecond").setValidated(true);
			}
		},

		onSelectingLocation: function (oEvent) {
			var sVal = oEvent.getParameter("value");
			if (sVal) {
				//validating the step 2 on selection of Location
				this.getView().byId("idSecond").setValidated(true);
				var component = sap.ui.component(sap.ui.core.Component.getOwnerIdFor(this.getView()));
				var ortArray = component.getModel("ortModel").getData();
				var i;
				for (i = 0; i < ortArray.length; i++) {
					if (ortArray[i].OrtText === sVal) {
						this.getModel("placeHolder").setProperty("/locationID", ortArray[i].OrtId);
						this.selFkm = ortArray[i].Fkm;
						this.selFstu = this._convertMinsToHHMM(ortArray[i].FStu);
						if (this.getView().byId("idTravelSegmentButton").getSelectedKey() === "yes") {
							this.getModel("placeHolder").setProperty("/fkm", this.selFkm);
							this.getModel("placeHolder").setProperty("/fstu", this.selFstu);
						}
						break;
					}
				}
			} else {
				this.getView().byId("idTravelSegmentButton").setSelectedKey("no");
				this.getView().byId("idReadings").setVisible(false);
				this.getModel("placeHolder").setProperty("/locationID", "");
				this.getModel("placeHolder").setProperty("/fkm", "");
				this.getModel("placeHolder").setProperty("/fstu", "");
				this.getModel("placeHolder").setProperty("/Tsatz", "");
				this.getModel("placeHolder").setProperty("/absenceTime", "");
				this.getModel("placeHolder").setProperty("/locationText", "");
				//Invalidating step 2 when Location is erased
				this.getView().byId("idSecond").setValidated(false);
			}
		},

		onChangeTravel: function (oEvent) {
			if ((this.byId("idOff").getValue()) !== "") {
				var selKey = oEvent.getParameter("item").getKey();
				if (selKey === "yes") {
					this.getModel("placeHolder").setProperty("/fkm", this.selFkm);
					this.getModel("placeHolder").setProperty("/fstu", this.selFstu);
					this.byId("idReadings").setVisible(true);
					this.getView().byId("idTxtTime").focus();

				} else if (selKey === "no") {
					this.byId("idReadings").setVisible(false);
					this.getModel("placeHolder").setProperty("/fkm", "");
					this.getModel("placeHolder").setProperty("/fstu", "");
					this.getModel("placeHolder").setProperty("/Tsatz", "");
					this.getModel("placeHolder").setProperty("/absenceTime", "");
				}
			} else {
				if (oEvent.getParameter("item").getKey() === "yes") {
					this.byId("idTravelSegmentButton").setSelectedKey("no");
					var bCompact = !!this.getView().$().closest(".sapUiSizeCompact").length;
					MessageBox.warning("Please Select a Location", {
						onClose: null,
						styleClass: bCompact ? "sapUiSizeCompact" : ""
					});
				}
			}
		},

		onPressLocationsDisplay: function () {
			var sInputValue = this.byId("idOff").getValue();
			if (!this.ort) {
				this.ort = sap.ui.xmlfragment(this.getView().getId(), "com.we.timesheet.fragment.LocationsDisplay", this);
				this.getView().addDependent(this.ort);
				/*	// create a filter for the binding
				this.ort.getBinding("items").filter([new Filter(
					"OrtText",
					sap.ui.model.FilterOperator.Contains, sInputValue
				)]);*/

				//this.getView().byId("idLocationsAll").setValue(sInputValue);
			}
			this.ort.open();
		},

		handleCloseLocations: function () {
			if (this.ort) {
				this.getView().removeDependent(this.ort);
				this.ort.destroy();
				this.ort = null;
			}
		},

		handleConfirmLocations: function (oEvent) {
			var sItem = oEvent.getParameter("selectedItem");
			var sOrtText = sItem.getBindingContext("LocationsModel").getProperty("OrtText");
			var sOrtId = sItem.getBindingContext("LocationsModel").getProperty("OrtId");
			this.selFkm = sItem.getBindingContext("LocationsModel").getProperty("Fkm");
			this.selFstu = this._convertMinsToHHMM(sItem.getBindingContext("LocationsModel").getProperty("Fstu"));

			//setting the selected values
			this.getModel("placeHolder").setProperty("/locationID", sOrtId);
			this.getView().byId("idOff").setValue(sOrtText);
			if (this.getView().byId("idTravelSegmentButton").getSelectedKey() === "yes") {
				this.getModel("placeHolder").setProperty("/fkm", this.selFkm);
				this.getModel("placeHolder").setProperty("/fstu", this.selFstu);
			}

			//validating the step 2 on selection of Location
			this.getView().byId("idSecond").setValidated(true);

			//destroying the LocationsDisplay fragment
			if (this.ort) {
				this.getView().removeDependent(this.ort);
				this.ort.destroy();
				this.ort = null;
			}
		},

		handleSearchLocations: function (oEvent) {
			var sValue = oEvent.getParameter("value");
			var oFilter1 = new Filter("OrtText", sap.ui.model.FilterOperator.Contains, sValue);
			var oFilter2 = new Filter("OrtId", FilterOperator.StartsWith, sValue);
			var oLocFilter = new Filter({
				filters: [oFilter1, oFilter2],
				and: false
			});
			var oBinding = oEvent.getSource().getBinding("items");
			oBinding.filter(oLocFilter);
		},

		/*	
			validateFstu: function(oEvent){
				var fstu = this.getView().byId("idTxtTime").getValue();
				if (fstu === ""){
					fstu = "00:00";
					this.getView().byId("idTxtTime").setValue(fstu);
				}
				var re = new RegExp("^(0[0-9]|1[0-9]|2[0-3]|[0-9]):[0-5][0-9]$");
				if (re.test(fstu)){
					//good value - do nothing
					if (this._checkMessageIfExists("msgFstuInvalidTime")){
						this._removeMessageFromTarget("msgFstuInvalidTime");
					}
				}
				else {
					if (!this._checkMessageIfExists("msgFstuInvalidTime")){
						this._messageManagerAdd("msgFstuInvalidTime", "Invalid Time Duration in format HH:mm", "Time Spent", "/fstu");
					}
				}
				this.validateManual();
			},
			*/

		onLiveChangeNumberInput: function (oEvent) {
			var v = parseFloat(oEvent.getSource().getValue());
			// RSR Bug Fixers - Basic validation for all input fields with numbers
			if (oEvent.getSource().getValue().length > 5) {
				oEvent.getSource().setValue(oEvent.getSource().getValue().slice(0, -1));
			}
			// 
			if (isNaN(v)) {
				this.v = '';
				//changes on 05.01 
				oEvent.getSource().setValue(this.v);
			}
		},

		onLiveChangeExpenceInput: function (oEvent) {
			var v = parseFloat(oEvent.getSource().getValue());
			// RSR Bug Fixers - Basic validation for Expence input fields with numbers
			if (oEvent.getSource().getValue().length > 7) {
				oEvent.getSource().setValue(oEvent.getSource().getValue().slice(0, -1)); //1000.21
				oEvent.getSource().setValue(parseFloat(oEvent.getSource().getValue()).toFixed(2));
			}
			if (isNaN(v)) {
				this.v = '';
				//changes on 05.01 
				oEvent.getSource().setValue(this.v);
			}
		},

		_convertMinsToHHMM: function (info) {
			/*	var hrs = parseInt(Number(info));
				var min = Math.round((Number(info)-hrs) * 60);
				return hrs+':'+min;*/
			if (info || info == 0) {
				var decimalTime = parseFloat(info);
				var hours = Math.floor((decimalTime / 60));
				var minutes = Math.floor((decimalTime % 60));
				if (hours < 10) {
					hours = "0" + hours;
				}
				if (minutes < 10) {
					minutes = "0" + minutes;
				}
				return (hours + ":" + minutes);
			}
		},

		/****************************************** Wizard 3rd screen ****************************************************/

		onChangeDate: function (oEvent) {
			this._removeMessageFromTarget("msgOverlap");
			this._removeMessageFromTarget("msgOverlapRange");
			this._removeMessageFromTarget("msgOverlapInner");
			//Removing Overlapping Warning state (if any) on change of Time 
			if (this.flagOverlapping) {
				this.getView().byId("TP2").setValueState("None");
				this.getView().byId("TP1").setValueState("None");
			}
			//validate Date
			if (!oEvent.getParameter("valid") || !oEvent.getParameter("value")) {
				this.startTimes.splice(0, this.startTimes.length);
				this.endTimes.splice(0, this.endTimes.length);
				if (!this._checkMessageIfExists("msgInvalidDate")) {
					this._messageManagerAdd("msgInvalidDate", "Invalid Date. Please select a valid Date", "Date", "/dateWork");
				}
				this.validateManual();
				return;
			} else {
				if (this._checkMessageIfExists("msgInvalidDate")) {
					this._removeMessageFromTarget("msgInvalidDate");
				}
				var workEntryDate = this.getView().byId("idDate").getDateValue();
				//For Overlap Validation - fetching time entries for the selected date
				this.fetchOverlapping(workEntryDate);

				//setting up Start Time's Initial Focused as Last End Time
				//this.setFocusedStartTime();
				this.validateManual();
			}
			//setting Exist work entries display table - Date filter for selected date - added on 27.11 for v2
			this._setWorkEntriesFilter(workEntryDate);
		},

		fetchOverlapping: function (workEntryDate) {
			this.flagCreateNew = true;
			var router = sap.ui.core.UIComponent.getRouterFor(this);
			if (router.getHashChanger().hash.split('/')[0] === 'wizardEdit') {
				this.flagCreateNew = false;
			} else {
				this.getView().byId("TP1").setInitialFocusedDateValue(null);
			}
			this.startTimes.splice(0, this.startTimes.length);
			this.endTimes.splice(0, this.endTimes.length);
			var oFormat = sap.ui.core.format.DateFormat.getInstance({
				pattern: "yyyy-MM-dd"
			});
			var workDateFilter = new Filter({
				path: "WorkDate",
				operator: sap.ui.model.FilterOperator.EQ,
				value1: oFormat.format(workEntryDate)
			});
			this.getView().getModel().read("/WorkEntrySet", {
				filters: [workDateFilter],
				success: function (oData, response) {
					this.startTimes = this._getTimeFields(oData.results, "StartTime");
					this.endTimes = this._getTimeFields(oData.results, "EndTime");
					this.savedEntries = oData.results;
					if (this.flagCreateNew) {
						this.endMsTimes = this._getMsTimeFields(oData.results, "EndTime");
						this.setFocusedStartTime();
					}
				}.bind(this)
			});
		},

		_getMsTimeFields: function (arr, field) {
			var output = [];
			var i;
			for (i = 0; i < arr.length; i++) {
				output.push(arr[i][field]);
			}
			return output;
		},

		_getTimeFields: function (arr, field) {
			var i;
			var output = [];
			for (i = 0; i < arr.length; i++) {
				output.push(this.formatter.pacificTimeFormat(arr[i][field]));
			}
			return output;
		},

		// Convert a time in hh:mm format to minutes
		timeToMins: function (time) {
			var b = time.split(':');
			return b[0] * 60 + +b[1];
		},

		// Convert minutes to a time in format hh:mm
		// could be more than 24 hours
		timeFromMins: function (mins) {
			var minsInt = parseInt(mins, 10);
			return Math.floor(minsInt / 60) + ":" + minsInt % 60;
		},

		_getDateEpoch: function (timeParam) {
			var parts = timeParam.split(":");
			var d = new Date();
			var epochTime = d.setHours(parts[0], parts[1], 0);
			return epochTime;
		},

		_getBreakEpoch: function (breakDur, startTime) {
			var breakMoment = this.timeFromMins(breakDur + this.timeToMins(startTime));
			var parts = breakMoment.split(":");
			var d = new Date();
			var epochTime = d.setHours(parts[0], parts[1], 0);
			return epochTime;
		},

		onChangeStartTime: function () {
			var oButtonText = this.getView().byId("idWizard").getProperty('finishButtonText');
			if (this._checkMessageIfExists("msgFromValue")) {
				this._removeMessageFromTarget("msgFromValue");
			}
			var tp1 = this.getView().byId("TP1").getValue();
			if (tp1 === "") {
				this._removeMessageFromTarget("msgEndLesser");
				this._removeMessageFromTarget("msgStartGreater");
				this._removeMessageFromTarget("msgWorkDurLessStart");
				this._removeMessageFromTarget("msgWorkDurLessEnd");
				this.getView().byId("idBreak").setValueState("None");
				this._removeMessageFromTarget("msgBreak");
				//this._messageManagerAdd("msgFromValue", "From Time Value Not Provided", "From", "/start"); Don't want to show this error msg while user is entering the times
			}
			var tp2 = this.getView().byId("TP2").getValue();
			var breakTime = this.getView().byId("idBreak").getValue();

			//Removing Overlapping Warning state for range overlapping on change of Time 
			if (this.flagOverlapping) {
				if (this._checkMessageIfExists("msgOverlapRange")) {
					this.getView().byId("TP2").setValueState("None");
					this.getView().byId("TP1").setValueState("None");
				}
			}
			//Basic validations
			if (tp1 !== "" && tp2 !== "") {
				if (breakTime !== "") {
					if (tp1 > tp2) {
						if (!this._checkMessageIfExists("msgStartGreater")) {
							this._messageManagerAdd("msgStartGreater", "Start Time greater than End Time", "From", "/start");
						}
					} else {
						this._removeMessageFromTarget("msgStartGreater");
						this._removeMessageFromTarget("msgEndLesser");
					}
					if (tp1 == tp2 && breakTime === 0) {
						if (oButtonText === "Save") {
							this.validateOverlapSave();
						} else {
							this.validateOverlapUpdate();
						}
						this.validateManual();
						return;
					}
					var time1 = this._getDateEpoch(tp1);
					var time2 = this._getDateEpoch(tp2);
					var breakEpoch = this._getBreakEpoch(breakTime, tp1);
					if (time2 - time1 < breakEpoch - time1) {
						if (!this._checkMessageIfExists("msgWorkDurLessStart")) {
							this._messageManagerAdd("msgWorkDurLessStart", "Work Duration lesser than Break time", "From Break", "/start");
							this.getView().byId("idBreak").setValueState("Error");
							this.getView().byId("idBreak").setValueStateText("Break Time more than Work Duration!");
						}
					} else {
						this._removeMessageFromTarget("msgEndLesser");
						this._removeMessageFromTarget("msgWorkDurLessStart");
						this._removeMessageFromTarget("msgWorkDurLessEnd");
						this.getView().byId("idBreak").setValueState("None");
						this._removeMessageFromTarget("msgBreak");
					}
				} else {
					if (tp1 > tp2) {
						if (!this._checkMessageIfExists("msgStartGreater")) {
							this._messageManagerAdd("msgStartGreater", "Start Time greater than End Time", "From", "/start");
						}
					} else {
						this._removeMessageFromTarget("msgStartGreater");
						this._removeMessageFromTarget("msgEndLesser");
						this._removeMessageFromTarget("msgWorkDurLessStart"); // check
					}
				}
			}
			if (oButtonText === "Save") {
				this.validateOverlapSave();
			} else {
				this.validateOverlapUpdate();
			}
			//setting Initial Focused value of TP2 as selected TP1 time
			this.getView().byId("TP2").setInitialFocusedDateValue(this.getView().byId("TP1").getDateValue());
			this.validateManual();
		},

		onChangeEndTime: function () {
			var oButtonText = this.getView().byId("idWizard").getProperty('finishButtonText');
			if (this._checkMessageIfExists("msgToValue")) {
				this._removeMessageFromTarget("msgToValue");
			}
			var tp1 = this.getView().byId("TP1").getValue();
			var tp2 = this.getView().byId("TP2").getValue();
			if (tp2 === "") {
				this._removeMessageFromTarget("msgEndLesser");
				this._removeMessageFromTarget("msgStartGreater");
				this._removeMessageFromTarget("msgWorkDurLessEnd");
				this._removeMessageFromTarget("msgWorkDurLessStart");
				this.getView().byId("idBreak").setValueState("None");
				this._removeMessageFromTarget("msgBreak");

				//this._messageManagerAdd("msgToValue", "To Time Value Not Provided", "To", "/end"); Don't want to show this error msg while user is entering the times
			}
			var breakTime = this.getView().byId("idBreak").getValue();

			//Removing Overlapping Warning state for range overlapping on change of Time 
			if (this.flagOverlapping) {
				if (this._checkMessageIfExists("msgOverlapRange")) {
					this.getView().byId("TP2").setValueState("None");
					this.getView().byId("TP1").setValueState("None");
				}
			}
			//Basic validations
			if (tp1 !== "" && tp2 !== "") {
				if (breakTime !== "") {
					if (tp1 > tp2) {
						if (!this._checkMessageIfExists("msgEndLesser")) {
							this._messageManagerAdd("msgEndLesser", "End Time lesser than Start Time", "To", "/end");
						}
					} else {
						this._removeMessageFromTarget("msgEndLesser");
						this._removeMessageFromTarget("msgStartGreater");
					}
					if (tp1 == tp2 && breakTime === 0) {
						if (oButtonText === "Save") {
							this.validateOverlapSave();
						} else {
							this.validateOverlapUpdate();
						}
						this.validateManual();
						return;
					}
					var time1 = this._getDateEpoch(tp1);
					var time2 = this._getDateEpoch(tp2);
					var breakEpoch = this._getBreakEpoch(breakTime, tp1);
					if (time2 - time1 < breakEpoch - time1) {
						if (!this._checkMessageIfExists("msgWorkDurLessEnd")) {
							this._messageManagerAdd("msgWorkDurLessEnd", "Work Duration lesser than Break time", "To Break", "/end");
							this.getView().byId("idBreak").setValueState("Error");
							this.getView().byId("idBreak").setValueStateText("Break Time more than Work Duration!");
						}
					} else {
						this._removeMessageFromTarget("msgStartGreater");
						this._removeMessageFromTarget("msgWorkDurLessEnd");
						this._removeMessageFromTarget("msgWorkDurLessStart");
						this.getView().byId("idBreak").setValueState("None");
						this._removeMessageFromTarget("msgBreak");
					}
				} else {
					if (tp1 > tp2) {
						if (!this._checkMessageIfExists("msgEndLesser")) {
							this._messageManagerAdd("msgEndLesser", "End Time lesser than Start Time", "To", "/end");
						}
					} else {
						this._removeMessageFromTarget("msgEndLesser");
						this._removeMessageFromTarget("msgStartGreater");
						this._removeMessageFromTarget("msgWorkDurLessEnd"); //check
					}
				}
			}
			if (oButtonText === "Save") {
				this.validateOverlapSave();
			} else {
				this.validateOverlapUpdate();
			}
			this.validateManual();
		},

		onChangeBreak: function () {
			var breakTime = this.getView().byId("idBreak").getValue();
			if (breakTime === "" || breakTime == 0) {
				breakTime = "0";
				this.getView().byId("idBreak").setValue(breakTime);
			}

			this._removeMessageFromTarget("msgBreak");
			var tp1 = this.getView().byId("TP1").getValue();
			var tp2 = this.getView().byId("TP2").getValue();

			if ((tp1 !== "") && (tp2 !== "")) {
				if (tp1 == tp2 && breakTime === 0) {
					this.validateManual();
					return;
				}
				var time1 = this._getDateEpoch(tp1);
				var time2 = this._getDateEpoch(tp2);
				var breakEpoch = this._getBreakEpoch(breakTime, tp1);
				if (time2 - time1 < breakEpoch - time1) {
					this._messageManagerAdd("msgBreak", "Break Time more than Work Duration!", "Break", "/pause");
				} else {
					//this.getView().byId("TP1").setValueState("None"); -- To be done
					//this.getView().byId("TP2").setValueState("None");
					this.getView().byId("idBreak").setValueState("None");
					this._removeMessageFromTarget("msgWorkDurLessStart");
					this._removeMessageFromTarget("msgWorkDurLessEnd");
					this._removeMessageFromTarget("msgWorkDurLess");
				}
			} else if (breakTime === "") {
				if ((tp1 !== "") && (tp2 !== "")) {
					if (tp1 > tp2) {
						//change nothing
						this.getView().byId("idBreak").setValueState("None");
						this._removeMessageFromTarget("msgWorkDurLessStart");
						this._removeMessageFromTarget("msgWorkDurLessEnd");
					} else {
						//this.getView().byId("TP1").setValueState("None");
						//this.getView().byId("TP2").setValueState("None");
						this.getView().byId("idBreak").setValueState("None");
						this._removeMessageFromTarget("msgWorkDurLessStart");
						this._removeMessageFromTarget("msgWorkDurLessEnd");
					}
				} else {
					this.getView().byId("idBreak").setValueState("None");
					this._removeMessageFromTarget("msgWorkDurLessStart");
					this._removeMessageFromTarget("msgWorkDurLessEnd");
				}
			}

			this.validateManual();
		},

		//added on 10.08.2022
		//helper function to validate whitespaces in description 
		// hasWhiteSpace: function (s) {
		// 	return /\s/g.test(s);
		// },

		onChangeDescription: function () {
			this._removeMessageFromTarget("msgDescrBlank");
			// this._onPSPElementCheck();
			var extValid = this.getModel("placeHolder").getProperty("/extValidation");
			if (extValid === false) {
				if (this.getView().byId("idDescr").getValue().replaceAll(/[^a-zA-Z0-9]/g, "") == "") {
					this._messageManagerAdd("msgDescrBlank", "Description can't be blank", "Description", "/desc");
					//Invalidting Directly
					this.getView().byId("idThird").setValidated(false);
					return;
				}
			} else {
				if (this.getView().byId("idDescr").getValue().replaceAll(/[^a-zA-Z0-9]/g, "") == "") {
					this._messageManagerAdd("msgDescrBlank", "Description can't be blank", "Description", "/desc");
					//Invalidting Directly
					this.getView().byId("idThird").setValidated(false);
					return;
				}
				if (this.getView().byId("idExtRef").getValue().replaceAll(/[^a-zA-Z0-9]/g, "") == "") {
					this._messageManagerAdd("msgDescrBlank", "External Reference can't be blank", "Description", "/desc");
					//Invalidting Directly
					this.getView().byId("idThird").setValidated(false);
					return;
				}
			}
			var tp1 = this.getView().byId("TP1").getValue();
			var tp2 = this.getView().byId("TP2").getValue();
			var extRef = this.getView().byId("idExtRef").getValue();
			if (tp1 !== "" && tp2 !== "") {
				//proceed - Happy flow
				this.validateManual();
			} else {
				if (tp1 === "" && tp2 !== "") {
					if (!this._checkMessageIfExists("msgFromValue")) {
						this._messageManagerAdd("msgFromValue", "From Time Value Not Provided", "From", "/start");
					}
				} else if (tp1 !== "" && tp2 === "") {
					if (!this._checkMessageIfExists("msgToValue")) {
						this._messageManagerAdd("msgToValue", "To Time Value Not Provided", "To", "/end");
					}
				} else {
					if (!this._checkMessageIfExists("msgToValue")) {
						this._messageManagerAdd("msgToValue", "To Time Value Not Provided", "To", "/end");
					}
					if (!this._checkMessageIfExists("msgFromValue")) {
						this._messageManagerAdd("msgFromValue", "From Time Value Not Provided", "From", "/start");
					}
				}

			}
			if (extRef) {
				if (extRef === "") {
					this._messageManagerAdd("msgDescrBlank", "Description can't be blank", "ExtRefDescription", "/externalrefdesc");
					//Invalidting Directly
					this.getView().byId("idThird").setValidated(false);
					return;
				}
			}
		},

		//RSR Added External reference Field Live Change
		onChangeExtRefDescription: function () {
			this._removeMessageFromTarget("msgDescrBlank");
			// var extValid = this.getModel("placeHolder").getProperty("/extValidation");
			if (this.getView().byId("idExtRef").getValue().replaceAll(/[^a-zA-Z0-9]/g, "") == "") {
				this._messageManagerAdd("msgDescrBlank", "Description can't be blank", "ExtRefDescription", "/externalrefdesc");
				//Invalidting Directly
				this.getView().byId("idThird").setValidated(false);
				return;
			}
			var tp1 = this.getView().byId("TP1").getValue();
			var tp2 = this.getView().byId("TP2").getValue();
			if (tp1 !== "" && tp2 !== "") {
				if (this.getView().byId("idDescr").getValue().replaceAll(/[^a-zA-Z0-9]/g, "") == "") {
					this._messageManagerAdd("msgDescrBlank", "Description can't be blank", "Description", "/desc");
					//Invalidting Directly
					this.getView().byId("idThird").setValidated(false);
					return;
				} else {
					//proceed - Happy flow
					this.validateManual();

				}
			} else {
				if (tp1 === "" && tp2 !== "") {
					if (!this._checkMessageIfExists("msgFromValue")) {
						this._messageManagerAdd("msgFromValue", "From Time Value Not Provided", "From", "/start");
					}
				} else if (tp1 !== "" && tp2 === "") {
					if (!this._checkMessageIfExists("msgToValue")) {
						this._messageManagerAdd("msgToValue", "To Time Value Not Provided", "To", "/end");
					}
				} else {
					if (!this._checkMessageIfExists("msgToValue")) {
						this._messageManagerAdd("msgToValue", "To Time Value Not Provided", "To", "/end");
					}
					if (!this._checkMessageIfExists("msgFromValue")) {
						this._messageManagerAdd("msgFromValue", "From Time Value Not Provided", "From", "/start");
					}
				}

			}
		},

		fetchDate: function () {
			var workEntryDate = this.getView().byId("idDate").getDateValue();
			workEntryDate = this.dateFormatter.format(workEntryDate) + 'T00:00:00';
			this.getModel("task").setProperty("/WorkDate", workEntryDate);
		},

		fetchStartTime: function () {
			var tp1 = this.getView().byId("TP1").getValue();
			if (tp1 === "") {
				//WRITE VALIDATION MESSAGE POPOVER
				return;
			}
			var task = this.getModel("task");
			var oType = new sap.ui.model.odata.type.Time({
				formatOptions: "PThh'H'mm'M'ss'S'"
			});
			var startTime = oType.parseValue(tp1, "string");
			task.setProperty("/StartTime", startTime);
		},

		fetchEndTime: function () {
			var tp2 = this.getView().byId("TP2").getValue();
			if (tp2 === "") {
				//WRITE VALIDATION MESSAGE POPOVER
				return;
			}
			var task = this.getModel("task");
			var oType = new sap.ui.model.odata.type.Time({
				formatOptions: "PThh'H'mm'M'ss'S'"
			});
			var endTime = oType.parseValue(tp2, "string");
			task.setProperty("/EndTime", endTime);
		},

		/*	fetchBreakDuration: function () {
				var breakTime = this.getView().byId("idBreak").getValue();
				var breakTimeMin;
				if (breakTime === "" || breakTime == 0) {
					breakTime = "00:00";
				}
				var timeParts = breakTime.split(":");
				if (timeParts[1]) {
					breakTimeMin = ((parseFloat(timeParts[0]) * 60) + parseFloat(timeParts[1]));
				} else {
					breakTimeMin = (parseFloat(timeParts[0]) * 60);
				}
				breakTimeMin = breakTimeMin.toString();
				this.getModel("task").setProperty("/Pause", breakTimeMin);
			},*/

		//	If using standard step Input control
		fetchBreakDuration: function () {
			var breakTime = this.getView().byId("idBreak").getValue();
			var breakTimeMin;
			if (breakTime === "" || breakTime == 0) {
				breakTime = "0";
			}

			breakTimeMin = breakTime.toString();
			this.getModel("task").setProperty("/Pause", breakTimeMin);
		},
		//----------------------------------------------------------------------------------------------	

		convertHHmmToMin: function (data) {
			var dataMin = 0;
			if (data === "") {
				data = "00:00";
			}
			var dataParts = data.split(":");
			if (dataParts[1]) {
				dataMin = ((parseFloat(dataParts[0]) * 60) + parseFloat(dataParts[1]));
			} else {
				dataMin = (parseFloat(dataParts[0]) * 60);
			}
			dataMin = dataMin.toString();
			return dataMin;
		},

		//saving just used psp to local storage for last used psp list
		localStorageSave: function () {
			var i;
			if (this.oStorage.get("lastUsedPSP") !== null) {
				this.arr = this.oStorage.get("lastUsedPSP");

			}
			this.arr.unshift({
				elem: this.sElement,
				project: this.sProject,
				header: this.sHeader
			});
			//checking for the duplicate psp entry if Last used psp list - from 2nd top entry
			for (i = 1; i < this.arr.length; i++) {
				if (this.arr[i].elem === this.sElement) {
					this.arr.splice(i, 1);
				}
			}
			//RSR Validation on showing PSP in devices
			// if(sap.ui.Device.system.desktop === true){
			// this.arr.splice(7);
			// this.oStorage.put("lastUsedPSP", this.arr);
			// }else{
			this.arr.splice(5);
			this.oStorage.put("lastUsedPSP", this.arr);
			// }

			//Local storing End Time of the entry just saved successfully
			var selDate = this.dateFormatter.format(this.getView().byId("idDate").getDateValue()) + 'T00:00:00';
			this.lastEndTime = {
				sDate: selDate,
				endTime: this.getView().byId("TP2").getDateValue()
			};
			this.oStorage.put("lastEndTime", this.lastEndTime);

		},
		//RSR Added extrefdes and replaceAll(/[^a-zA-Z0-9]/g, "") validation
		validateManual: function () {
			this.flagValidate = false;
			var tp1 = this.getView().byId("TP1").getValue();
			var tp2 = this.getView().byId("TP2").getValue();
			var descr = this.getView().byId("idDescr").getValue().replaceAll(/[^a-zA-Z0-9]/g, "");
			var extrefdes = this.getView().byId("idExtRef").getValue().replaceAll(/[^a-zA-Z0-9]/g, "");
			var v = this.getModel("placeHolder").getProperty("/extValidation");
			if (v === true) {
				if (descr !== "" && extrefdes !== "" && tp1 !== "" && tp2 !== "") {
					if (this.getModel("device").getProperty("/system/phone")) {
						if (!this._checkMessageIfExists("msgFromValue") && !this._checkMessageIfExists("msgToValue") &&
							!this._checkMessageIfExists("msgStartGreater") && !this._checkMessageIfExists("msgEndLesser") &&
							!this._checkMessageIfExists("msgWorkDurLessStart") && !this._checkMessageIfExists("msgWorkDurLessEnd") &&
							!this._checkMessageIfExists("msgBreak") && !this._checkMessageIfExists("msgInvalidDate") &&
							!this._checkMessageIfExists("msgBreakInvalidTime") && !this._checkMessageIfExists("msgFstuInvalidTime")) {
							this.getView().byId("idThird").setValidated(true);
						} else {
							this.getView().byId("idThird").setValidated(false);
							this.flagValidate = true;
						}
					} else {
						if (!this._checkMessageIfExists("msgFromValue") && !this._checkMessageIfExists("msgToValue") &&
							!this._checkMessageIfExists("msgStartGreater") && !this._checkMessageIfExists("msgEndLesser") &&
							!this._checkMessageIfExists("msgWorkDurLessStart") && !this._checkMessageIfExists("msgWorkDurLessEnd") &&
							!this._checkMessageIfExists("msgBreak") && !this._checkMessageIfExists("msgInvalidDate") &&
							!this._checkMessageIfExists("msgBreakInvalidTime") && !this._checkMessageIfExists("msgFstuInvalidTime") &&
							!this._checkMessageIfExists("msgOverlap") && !this._checkMessageIfExists("msgOverlapRange") && !this._checkMessageIfExists(
								"msgOverlapInner")) {
							this.getView().byId("idThird").setValidated(true);
						} else {
							this.getView().byId("idThird").setValidated(false);
							this.flagValidate = true;
						}
					}
				} else {
					this.getView().byId("idThird").setValidated(false);
					this.flagValidate = true;
				}
			} else {
				if (descr !== "" && tp1 !== "" && tp2 !== "") {
					if (this.getModel("device").getProperty("/system/phone")) {
						if (!this._checkMessageIfExists("msgFromValue") && !this._checkMessageIfExists("msgToValue") &&
							!this._checkMessageIfExists("msgStartGreater") && !this._checkMessageIfExists("msgEndLesser") &&
							!this._checkMessageIfExists("msgWorkDurLessStart") && !this._checkMessageIfExists("msgWorkDurLessEnd") &&
							!this._checkMessageIfExists("msgBreak") && !this._checkMessageIfExists("msgInvalidDate") &&
							!this._checkMessageIfExists("msgBreakInvalidTime") && !this._checkMessageIfExists("msgFstuInvalidTime")) {
							this.getView().byId("idThird").setValidated(true);
						} else {
							this.getView().byId("idThird").setValidated(false);
							this.flagValidate = true;
						}
					} else {
						if (!this._checkMessageIfExists("msgFromValue") && !this._checkMessageIfExists("msgToValue") &&
							!this._checkMessageIfExists("msgStartGreater") && !this._checkMessageIfExists("msgEndLesser") &&
							!this._checkMessageIfExists("msgWorkDurLessStart") && !this._checkMessageIfExists("msgWorkDurLessEnd") &&
							!this._checkMessageIfExists("msgBreak") && !this._checkMessageIfExists("msgInvalidDate") &&
							!this._checkMessageIfExists("msgBreakInvalidTime") && !this._checkMessageIfExists("msgFstuInvalidTime") &&
							!this._checkMessageIfExists("msgOverlap") && !this._checkMessageIfExists("msgOverlapRange") && !this._checkMessageIfExists(
								"msgOverlapInner")) {
							this.getView().byId("idThird").setValidated(true);
						} else {
							this.getView().byId("idThird").setValidated(false);
							this.flagValidate = true;
						}
					}
				} else {
					this.getView().byId("idThird").setValidated(false);
					this.flagValidate = true;
				}
			}
			return this.flagValidate;
		},

		validateOverlapSave: function () {
			this.flagOverlapping = false;
			this._removeMessageFromTarget("msgOverlap");
			this._removeMessageFromTarget("msgOverlapRange");
			this._removeMessageFromTarget("msgOverlapInner");
			var i;
			var tp1 = this.getView().byId("TP1").getValue();
			var tp2 = this.getView().byId("TP2").getValue();
			for (i = 0; i < this.startTimes.length; i++) {
				if (this.startTimes[i] !== this.endTimes[i]) {
					if (tp1 !== "" && tp1 > this.startTimes[i] && tp1 < this.endTimes[i]) {
						if (tp2 !== "" && tp2 > this.startTimes[i] && tp2 < this.endTimes[i]) {
							this._MessageManager.addMessages(
								new sap.ui.core.message.Message({
									code: "msgOverlapInner",
									type: sap.ui.core.MessageType.Warning,
									message: "To time overlapping saved entry",
									/*	description: this.savedEntries[i].ShortText+"\n"+this.savedEntries[i].WbsElement+"\n \n"+this.startTimes[i]+" - "+this.endTimes[i],*/
									additionalText: this.startTimes[i] + " - " + this.endTimes[i] + " ~~~ " + this.savedEntries[i].ShortText,
									target: "/end",
									processor: this.getView().getModel("placeHolder")

								})
							);
						}
						this._MessageManager.addMessages(
							new sap.ui.core.message.Message({
								code: "msgOverlap",
								type: sap.ui.core.MessageType.Warning,
								message: "From time overlapping saved entry",
								/*description: this.savedEntries[i].ShortText+"\n"+this.savedEntries[i].WbsElement+"\n \n"+this.startTimes[i]+" - "+this.endTimes[i],*/
								additionalText: this.startTimes[i] + " - " + this.endTimes[i] + " ~~~ " + this.savedEntries[i].ShortText,
								target: "/start",
								processor: this.getView().getModel("placeHolder")
							})
						);
						this.flagOverlapping = true;
						continue;
					} else if (tp2 !== "" && tp2 > this.startTimes[i] && tp2 < this.endTimes[i]) {
						if (tp1 !== "" && tp1 < this.endTimes[i] && tp1 > this.startTimes[i]) {
							this._MessageManager.addMessages(
								new sap.ui.core.message.Message({
									code: "msgOverlapInner",
									type: sap.ui.core.MessageType.Warning,
									message: "From time overlapping saved entry",
									/*description: this.savedEntries[i].ShortText+"\n"+this.savedEntries[i].WbsElement+"\n \n"+this.startTimes[i]+" - "+this.endTimes[i],*/
									additionalText: this.startTimes[i] + " - " + this.endTimes[i] + " ~~~ " + this.savedEntries[i].ShortText,
									target: "/start",
									processor: this.getView().getModel("placeHolder")
								})
							);
						}
						this._MessageManager.addMessages(
							new sap.ui.core.message.Message({
								code: "msgOverlap",
								type: sap.ui.core.MessageType.Warning,
								message: "To time overlapping saved entry",
								/*description: this.savedEntries[i].ShortText+"\n"+this.savedEntries[i].WbsElement+"\n \n"+this.startTimes[i]+" - "+this.endTimes[i],*/
								additionalText: this.startTimes[i] + " - " + this.endTimes[i] + " ~~~ " + this.savedEntries[i].ShortText,
								target: "/end",
								processor: this.getView().getModel("placeHolder")
							})
						);
						this.flagOverlapping = true;
						continue;
					} else if (tp1 !== "" && tp1 <= this.startTimes[i] && tp2 !== "" && tp2 >= this.endTimes[i]) {
						setTimeout(function () {
							this.getView().byId("TP1").setValueState("Warning");
							this.getView().byId("TP1").setValueStateText("Selected time range overlapping saved entry");
							this.getView().byId("TP2").setValueState("Warning");
							this.getView().byId("TP2").setValueStateText("Selected time range overlapping saved entry");
						}.bind(this), 100);
						this._MessageManager.addMessages(
							new sap.ui.core.message.Message({
								code: "msgOverlapRange",
								type: sap.ui.core.MessageType.Warning,
								message: "Selected time range overlapping saved entry",
								description: this.savedEntries[i].ShortText + "\n" + this.savedEntries[i].WbsElement + "\n \n" + this.startTimes[i] +
									" - " +
									this.endTimes[i],
								additionalText: this.startTimes[i] + " - " + this.endTimes[i] + " ~~~ " + this.savedEntries[i].ShortText

							})
						);
						this.flagOverlapping = true;
						continue;
					}
				} else if (this.startTimes[i] == this.endTimes[i]) {
					if (tp1 !== "" && tp1 == this.startTimes[i] && tp2 !== "" && tp2 == this.endTimes[i]) {
						setTimeout(function () {
							this.getView().byId("TP1").setValueState("Warning");
							this.getView().byId("TP1").setValueStateText("Selected time range overlapping saved entry");
							this.getView().byId("TP2").setValueState("Warning");
							this.getView().byId("TP2").setValueStateText("Selected time range overlapping saved entry");
						}.bind(this), 100);
						this._MessageManager.addMessages(
							new sap.ui.core.message.Message({
								code: "msgOverlapRange",
								type: sap.ui.core.MessageType.Warning,
								message: "Selected time range overlapping saved entry",
								description: this.savedEntries[i].ShortText + "\n" + this.savedEntries[i].WbsElement + "\n \n" + this.startTimes[i] +
									" - " +
									this.endTimes[i],
								additionalText: this.startTimes[i] + " - " + this.endTimes[i] + " ~~~ " + this.savedEntries[i].ShortText

							})
						);
						this.flagOverlapping = true;
						continue;
					} else if (tp1 !== "" && tp1 < this.startTimes[i] && tp2 !== "" && tp2 > this.endTimes[i]) {
						setTimeout(function () {
							this.getView().byId("TP1").setValueState("Warning");
							this.getView().byId("TP1").setValueStateText("Selected time range overlapping saved entry");
							this.getView().byId("TP2").setValueState("Warning");
							this.getView().byId("TP2").setValueStateText("Selected time range overlapping saved entry");
						}.bind(this), 100);
						this._MessageManager.addMessages(
							new sap.ui.core.message.Message({
								code: "msgOverlapRange",
								type: sap.ui.core.MessageType.Warning,
								message: "Selected time range overlapping saved entry",
								description: this.savedEntries[i].ShortText + "\n" + this.savedEntries[i].WbsElement + "\n \n" + this.startTimes[i] +
									" - " +
									this.endTimes[i],
								additionalText: this.startTimes[i] + " - " + this.endTimes[i] + " ~~~ " + this.savedEntries[i].ShortText

							})
						);
						this.flagOverlapping = true;
						continue;
					}
				}
			}
			if (this.flagOverlapping) {
				if (!(this.getModel("device").getProperty("/system/phone"))) {
					setTimeout(function () {
						this.oMP.getBinding("items").refresh(true);
						this.oMP.openBy(this.getView().byId("messagePopoverBtn"));
					}.bind(this), 100);
				}
			}
			return this.flagOverlapping;
		},

		_checkMessageIfExists: function (code) {
			var msgExists = false;
			this._MessageManager.getMessageModel().getData().forEach(function (oMessage) {
				if (oMessage.code === code) {
					msgExists = true;
				}
			});
			return msgExists;
		},

		_messageManagerAdd: function (code, msg, addText, target) {
			this._MessageManager.addMessages(
				new sap.ui.core.message.Message({
					code: code,
					type: sap.ui.core.MessageType.Error,
					message: msg,
					additionalText: addText,
					target: target,
					processor: this.getView().getModel("placeHolder")
				})
			);

		},

		_removeMessageFromTarget: function (code) {
			this.msgDelflag = false;
			this._MessageManager.getMessageModel().getData().forEach(function (oMessage) {
				if (oMessage.code === code) {
					this._MessageManager.removeMessages(oMessage);
					this.msgDelflag = true;
				}
			}.bind(this));
			return this.msgDelflag;
		},

		validateOverlapUpdate: function () {
			this.flagOverlapping = false;
			this._removeMessageFromTarget("msgOverlap");
			this._removeMessageFromTarget("msgOverlapRange");
			this._removeMessageFromTarget("msgOverlapInner");
			var i;
			var tp1 = this.getView().byId("TP1").getValue();
			var tp2 = this.getView().byId("TP2").getValue();
			var orgStartTime = this.formatter.pacificTimeFormat(this.getModel("tempModel").getProperty("/startTime"));
			for (i = 0; i < this.startTimes.length; i++) {
				if (this.startTimes[i] == orgStartTime) {
					continue;
				} else {
					if (this.startTimes[i] !== this.endTimes[i]) {
						if (tp1 !== "" && tp1 > this.startTimes[i] && tp1 < this.endTimes[i]) {
							if (tp2 !== "" && tp2 > this.startTimes[i] && tp2 < this.endTimes[i]) {
								this._MessageManager.addMessages(
									new sap.ui.core.message.Message({
										code: "msgOverlapInner",
										type: sap.ui.core.MessageType.Warning,
										message: "To time overlapping saved entry",
										/*	description: this.savedEntries[i].ShortText+"\n"+this.savedEntries[i].WbsElement+"\n \n"+this.startTimes[i]+" - "+this.endTimes[i],*/
										additionalText: this.startTimes[i] + " - " + this.endTimes[i] + " ~~~ " + this.savedEntries[i].ShortText,
										target: "/end",
										processor: this.getView().getModel("placeHolder")

									})
								);
							}
							this._MessageManager.addMessages(
								new sap.ui.core.message.Message({
									code: "msgOverlap",
									type: sap.ui.core.MessageType.Warning,
									message: "From time overlapping saved entry",
									/*description: this.savedEntries[i].ShortText+"\n"+this.savedEntries[i].WbsElement+"\n \n"+this.startTimes[i]+" - "+this.endTimes[i],*/
									additionalText: this.startTimes[i] + " - " + this.endTimes[i] + " ~~~ " + this.savedEntries[i].ShortText,
									target: "/start",
									processor: this.getView().getModel("placeHolder")
								})
							);
							this.flagOverlapping = true;
							continue;
						} else if (tp2 !== "" && tp2 > this.startTimes[i] && tp2 < this.endTimes[i]) {
							if (tp1 !== "" && tp1 < this.endTimes[i] && tp1 > this.startTimes[i]) {
								this._MessageManager.addMessages(
									new sap.ui.core.message.Message({
										code: "msgOverlapInner",
										type: sap.ui.core.MessageType.Warning,
										message: "From time overlapping saved entry",
										/*description: this.savedEntries[i].ShortText+"\n"+this.savedEntries[i].WbsElement+"\n \n"+this.startTimes[i]+" - "+this.endTimes[i],*/
										additionalText: this.startTimes[i] + " - " + this.endTimes[i] + " ~~~ " + this.savedEntries[i].ShortText,
										target: "/start",
										processor: this.getView().getModel("placeHolder")
									})
								);
							}
							this._MessageManager.addMessages(
								new sap.ui.core.message.Message({
									code: "msgOverlap",
									type: sap.ui.core.MessageType.Warning,
									message: "To time overlapping saved entry",
									/*description: this.savedEntries[i].ShortText+"\n"+this.savedEntries[i].WbsElement+"\n \n"+this.startTimes[i]+" - "+this.endTimes[i],*/
									additionalText: this.startTimes[i] + " - " + this.endTimes[i] + " ~~~ " + this.savedEntries[i].ShortText,
									target: "/end",
									processor: this.getView().getModel("placeHolder")
								})
							);
							this.flagOverlapping = true;
							continue;
						} else if (tp1 !== "" && tp1 <= this.startTimes[i] && tp2 !== "" && tp2 >= this.endTimes[i]) {
							setTimeout(function () {
								this.getView().byId("TP1").setValueState("Warning");
								this.getView().byId("TP1").setValueStateText("Selected time range overlapping saved entry");
								this.getView().byId("TP2").setValueState("Warning");
								this.getView().byId("TP2").setValueStateText("Selected time range overlapping saved entry");
							}.bind(this), 100);
							this._MessageManager.addMessages(
								new sap.ui.core.message.Message({
									code: "msgOverlapRange",
									type: sap.ui.core.MessageType.Warning,
									message: "Selected time range overlapping saved entry",
									description: this.savedEntries[i].ShortText + "\n" + this.savedEntries[i].WbsElement + "\n \n" + this.startTimes[i] +
										" - " +
										this.endTimes[i],
									additionalText: this.startTimes[i] + " - " + this.endTimes[i] + " ~~~ " + this.savedEntries[i].ShortText

								})
							);
							this.flagOverlapping = true;
							continue;
						}
					} else if (this.startTimes[i] == this.endTimes[i]) {
						if (tp1 !== "" && tp1 == this.startTimes[i] && tp2 !== "" && tp2 == this.endTimes[i]) {
							setTimeout(function () {
								this.getView().byId("TP1").setValueState("Warning");
								this.getView().byId("TP1").setValueStateText("Selected time range overlapping saved entry");
								this.getView().byId("TP2").setValueState("Warning");
								this.getView().byId("TP2").setValueStateText("Selected time range overlapping saved entry");
							}.bind(this), 100);
							this._MessageManager.addMessages(
								new sap.ui.core.message.Message({
									code: "msgOverlapRange",
									type: sap.ui.core.MessageType.Warning,
									message: "Selected time range overlapping saved entry",
									description: this.savedEntries[i].ShortText + "\n" + this.savedEntries[i].WbsElement + "\n \n" + this.startTimes[i] +
										" - " +
										this.endTimes[i],
									additionalText: this.startTimes[i] + " - " + this.endTimes[i] + " ~~~ " + this.savedEntries[i].ShortText

								})
							);
							this.flagOverlapping = true;
							continue;
						} else if (tp1 !== "" && tp1 < this.startTimes[i] && tp2 !== "" && tp2 > this.endTimes[i]) {
							setTimeout(function () {
								this.getView().byId("TP1").setValueState("Warning");
								this.getView().byId("TP1").setValueStateText("Selected time range overlapping saved entry");
								this.getView().byId("TP2").setValueState("Warning");
								this.getView().byId("TP2").setValueStateText("Selected time range overlapping saved entry");
							}.bind(this), 100);
							this._MessageManager.addMessages(
								new sap.ui.core.message.Message({
									code: "msgOverlapRange",
									type: sap.ui.core.MessageType.Warning,
									message: "Selected time range overlapping saved entry",
									description: this.savedEntries[i].ShortText + "\n" + this.savedEntries[i].WbsElement + "\n \n" + this.startTimes[i] +
										" - " +
										this.endTimes[i],
									additionalText: this.startTimes[i] + " - " + this.endTimes[i] + " ~~~ " + this.savedEntries[i].ShortText

								})
							);
							this.flagOverlapping = true;
							continue;
						}
					}
				}
			}
			if (this.flagOverlapping) {
				setTimeout(function () {
					this.oMP.getBinding("items").refresh(true);
					if (!(this.getModel("device").getProperty("/system/phone"))) {
						this.oMP.openBy(this.getView().byId("messagePopoverBtn"));
					}
				}.bind(this), 100);
			}
			return this.flagOverlapping;
		},

		onPressSave: function (oEvent) {
			this.flagedit = false;
			this.fetchDate();
			this.fetchStartTime();
			this.fetchEndTime();
			this.fetchBreakDuration();
			var that = this;
			var task = this.getModel("task");
			var payLoad = task.getData();
			var oButtonText = oEvent.getSource().getProperty('finishButtonText');
			var extValid = this.getModel("placeHolder").getProperty("/extValidation");
			if (!extValid) {
				this.getModel("placeHolder").setProperty("/externalrefdesc", "");
			}
			if (this.getModel("placeHolder")) {
				if (this.getModel("placeHolder").getProperty("/psp")) {
					payLoad.WbsElement = this.getModel("placeHolder").getProperty("/psp");
				}
				if (this.getModel("placeHolder").getProperty("/locationID")) {
					payLoad.Ort = this.getModel("placeHolder").getProperty("/locationID");
				}
				if (this.getModel("placeHolder").getProperty("/fstu")) {
					payLoad.Fstu = this.getModel("placeHolder").getProperty("/fstu");
					payLoad.Fstu = this.convertHHmmToMin(payLoad.Fstu);
				}
				if (this.getModel("placeHolder").getProperty("/fkm")) {
					payLoad.Fkm = this.getModel("placeHolder").getProperty("/fkm");
				}
				if (this.getModel("placeHolder").getProperty("/Tsatz")) {
					payLoad.Tsatz = this.getModel("placeHolder").getProperty("/Tsatz");
				}
				if (this.getModel("placeHolder").getProperty("/absenceTime")) {
					payLoad.Kzrz = this.getModel("placeHolder").getProperty("/absenceTime");
					payLoad.Kzrz = this.convertHHmmToMin(payLoad.Kzrz);
				}
				if (this.getModel("placeHolder").getProperty("/desc")) {
					payLoad.ShortText = this.getModel("placeHolder").getProperty("/desc");
				}
				if (this.getModel("placeHolder").getProperty("/externalrefdesc")) {
					payLoad.ExtReference = this.getModel("placeHolder").getProperty("/externalrefdesc");
				}
				if (this.getModel("placeHolder").getProperty("/Nk")) {
					payLoad.Nk = this.getModel("placeHolder").getProperty("/Nk");

				}
			}
			var oModel = this.getModel();
			oModel.oHeader = {
				"Content-Type": "application/json;odata=minimalmetadata",
				"DataServiceVersion": "2.0"
			};
			if (oButtonText == "Save") {
				if (this.validateOverlapSave()) {
					this.getView().byId("idThird").setValidated(false);

					this.oMP.openBy(this.getView().byId("messagePopoverBtn"));

					return;
				}
				oModel.create("/WorkEntrySet", payLoad, {
					success: function (oData) {
						if (!that.Msg) {
							that.Msg = sap.ui.xmlfragment(that.getView().getId(), "com.we.timesheet.fragment.SuccessWorkEntry",
								that);
							that.getView().addDependent(that.Msg);

						}
						that.Msg.open();
					},
					error: function (oError) {

						var messgae = JSON.parse(oError.responseText);
						messgae = messgae.error.message.value;
						sap.m.MessageBox.show(
							messgae, {
								icon: sap.m.MessageBox.Icon.ERROR,
								title: "Error",
								actions: [sap.m.MessageBox.Action.OK]
							});
					}
				});
			} else {
				if (this.validateOverlapUpdate()) {
					this.getView().byId("idThird").setValidated(false);

					this.oMP.openBy(this.getView().byId("messagePopoverBtn"));

					return;
				}
				//RSR - Check on Ext ref field in Edit function
				if (this.validateManual()) {
					this.getView().byId("idThird").setValidated(false);
					return;
				}
				//
				payLoad.RowNo = this.getModel("tempModel").getProperty("/RowNo");
				oModel.update("/WorkEntrySet('" + payLoad.RowNo + "')", payLoad, {
					success: function (oData) {
						if (!that.Msg) {
							that.Msg = sap.ui.xmlfragment(that.getView().getId(), "com.we.timesheet.fragment.SuccessWorkEntry",
								that);
							that.getView().addDependent(that.Msg);

						}
						that.Msg.open();
					},
					error: function (oError) {

						var messgae = JSON.parse(oError.responseText);
						messgae = messgae.error.message.value;
						sap.m.MessageBox.show(
							messgae, {
								icon: sap.m.MessageBox.Icon.ERROR,
								title: "Error",
								actions: [sap.m.MessageBox.Action.OK]
							});
					}
				});
			}
		},

		onSuccessEntry: function () {
			this.localStorageSave();
			var workDate = this.getModel("task").getProperty("/WorkDate");
			var b = workDate.split(/\D+/);
			var jsDate = new Date(b[0], b[1] - 1, b[2]);
			var oFormat = sap.ui.core.format.DateFormat.getInstance({
				pattern: "yyyy-MM-dd"
			});
			var workDateFilter = new Filter({
				path: "WorkDate",
				operator: sap.ui.model.FilterOperator.EQ,
				value1: oFormat.format(jsDate)
			});
			this.getView().getModel().read("/WorkEntrySet", {
				filters: [workDateFilter],
				success: function (oData, response) {
					this._legendDisplay(oData, jsDate);
				}.bind(this)
			});
		},

		_legendDisplay: function (oData, oDate) {
			var that = this,
				t2 = 0,
				totalHour = 0,
				totalDistance = 0,
				totalTravellingTime = 0;
			this.getOwnerComponent().oOverviewModel.setDefaultBindingMode('OneWay');

			var oWorkedDate = this.formatter.getDateFormatter().format(oDate);
			/*var checkIfExists = this.lookup(oWorkedDate);
			var oOverview = this.getOwnerComponent().oOverviewModel.getData().OverViewData;
*/
			if (oData.results.length > 0) {
				oData.results.forEach(function (item) {
					var work1 = Number(item.WorkDuration);
					t2 = work1 + t2;

					var dist = Number(item.Fkm);
					totalDistance = dist + totalDistance;

					var time = Number(item.Fstu);
					totalTravellingTime = totalTravellingTime + time;
				});
				//	var totalHour  = 0;
				if (t2 != 0)
					totalHour = that.formatter.timeDifference(t2);
				//that.getView().byId("idProgressBar").setDisplayValue(totalHour + " of 8 hours");

				//set scale of Progress indicator
				switch (true) {
				case (14400 < t2 && t2 < 28800):
					//	var oSpecialDate = that._getSpecialDate(oDate);
					//that.getView().byId("calendar").removeSpecialDate(oSpecialDate);
					that.getView().byId("idProgressBar").setVisible(true);
					that.getView().byId("idProgressBar").setState("Warning");
					that.getView().byId("idProgressBar").setPercentValue((t2 * 100) / (8 * 3600));
					that.getView().byId("idProgressBar").setDisplayValue(totalHour + " of 8 hours");
					that.getView().byId("idProgressTextSucc").setText("Please note: You entered less than 8 hours for this day.");

					break;
				case (t2 >= 28800):

					that.getView().byId("idProgressBar").setVisible(true);
					that.getView().byId("idProgressBar").setState("Success");
					that.getView().byId("idProgressBar").setPercentValue(100);
					that.getView().byId("idProgressBar").setDisplayValue(totalHour);
					that.getView().byId('idProgressTextSucc').setText('');
					/*	if (t2 > 28800) {
							that.getView().byId('idProgressTextSucc').setText('You have worked extra hours for the day.');
						} else if (t2 === 28800) {
							that.getView().byId('idProgressTextSucc').setText('');
						}*/
					break;
				case (0 < t2 && t2 <= 14400):

					that.getView().byId("idProgressBar").setVisible(true);
					that.getView().byId("idProgressBar").setState("Error");
					that.getView().byId("idProgressBar").setPercentValue((t2 * 100) / (8 * 3600));
					that.getView().byId("idProgressBar").setDisplayValue(totalHour + " of 8 hours");
					that.getView().byId("idProgressTextSucc").setText("Please note: You entered less than 8 hours for this day.");

					break;

				}
			} else {
				this.getView().byId("idProgressBar").setVisible(false);
				this.getView().byId("idProgressTextSucc").setText("No entries found.");

			}
			//this._setTableHeader(oDate);
		},

		onPressCreateAnother: function () {
			if (this.Msg) {
				this.Msg.destroy();
				this.Msg = null;
			}
			if (!this.takeOver) {
				this.takeOver = sap.ui.xmlfragment(this.getView().getId(), "com.we.timesheet.fragment.OvertakeData",
					this);
				this.getView().addDependent(this.takeOver);
			}
			this.takeOver.open();
		},
		//RSR Added this.getModel("placeHolder").setProperty("/externalrefdesc", "");
		onPressTakeOverData: function () {
			this.getView().byId('idWizard').setFinishButtonText('Save');
			this.flagOverlapping = false;
			if (this._MessageManager) {
				this._MessageManager.removeAllMessages();
			}
			this.selFkm = null;
			this.selFstu = null;

			var customer = this.getView().byId("idCheckCustomer").getSelected();
			var place = this.getView().byId("idCheckPlace").getSelected();

			//setting up InitialFocused time of Next Start Time as Last End Time 
			var workEntryDate = this.getView().byId("idDate").getDateValue();
			this.fetchOverlapping(workEntryDate);
			this.getView().byId("idTxtTime").setInitialFocusedDateValue(new Date(0 + (new Date().getTimezoneOffset() * 60000)));
			this.getView().byId("idAbsenceTime").setInitialFocusedDateValue(new Date(0 + (new Date().getTimezoneOffset() * 60000)));
			this.getView().byId("idBreak").setValue(0);

			if (customer && !place) {
				//setting up placeHolder model accordingly
				this.getModel("placeHolder").setProperty("/start", "");
				this.getModel("placeHolder").setProperty("/end", "");
				this.getModel("placeHolder").setProperty("/pause", "0");
				this.getModel("placeHolder").setProperty("/desc", "");
				this.getModel("placeHolder").setProperty("/externalrefdesc", "");
				this.getModel("placeHolder").setProperty("/locationID", "");
				this.getModel("placeHolder").setProperty("/fkm", "0");
				this.getModel("placeHolder").setProperty("/fstu", "0");
				this.getModel("placeHolder").setProperty("/Tsatz", "");
				this.getModel("placeHolder").setProperty("/Nk", "");
				this.getModel("placeHolder").setProperty("/absenceTime", "0");
				this.getModel("placeHolder").setProperty("/locationText", "");

				this.custFilter = null;
				this.billableFilter = null;
				this.sCust = null;
				//resetting Office Panel
				this.getView().byId("idTravelSegmentButton").setSelectedKey("no");
				this.getView().byId("idReadings").setVisible(false);
				this.getView().byId("idLocSegmentedButton").setSelectedKey("idBtnHome");
				this.getView().byId("idPanelPlace").setVisible(false);

				this.getView().byId("idWizard").setCurrentStep(this.getView().byId("idFirst"));
				this.getView().byId("idFirst").setValidated(true);
				this.getView().byId("idThird").setValidated(false);
			} else if (customer && place) {
				this.locationTakeover = true;
				this.getModel("placeHolder").setProperty("/start", "");
				this.getModel("placeHolder").setProperty("/end", "");
				this.getModel("placeHolder").setProperty("/pause", "0");
				this.getModel("placeHolder").setProperty("/desc", "");
				this.getModel("placeHolder").setProperty("/externalrefdesc", "");
				this.getModel("placeHolder").setProperty("/Nk", "");

				this.getView().byId("idWizard").setCurrentStep(this.getView().byId("idFirst"));
				this.getView().byId("idFirst").setValidated(true);
				this.getView().byId("idThird").fireActivate();
				this.getView().byId("idThird").setValidated(false);
			} else if (!customer && place) {
				this.locationTakeover = true;
				this.getModel("placeHolder").setProperty("/start", "");
				this.getModel("placeHolder").setProperty("/end", "");
				this.getModel("placeHolder").setProperty("/pause", "0");
				this.getModel("placeHolder").setProperty("/desc", "");
				this.getModel("placeHolder").setProperty("/externalrefdesc", "");
				this.getModel("placeHolder").setProperty("/psp", "");
				this.getModel("placeHolder").setProperty("/Nk", "");
				//setting up Local storage data
				var wbs = this.oStorage.get("lastUsedPSP");
				this.lastUsed.setData(wbs);
				this.getView().byId("pspList").setVisible(false);
				this.getView().byId("pspLastUsedList").setVisible(true);

				this.custFilter = null;
				this.billableFilter = null;
				this.sCust = null;
				this.getView().byId("idCustVal").setSelectedKey("");
				/*	this.getView().byId("idbill").setSelectedKey("none");
					this.getView().byId("idbill").setSelectedButton("none");*/
				this.getView().byId("pspList").getBinding("items").filter([]);
				this.getView().byId("pspList").removeSelections(true);
				this.getView().byId("pspLastUsedList").removeSelections(true);

				this.getView().byId("idWizard").setCurrentStep(this.getView().byId("idFirst"));
				this.getView().byId("idFirst").setValidated(false);
				this.getView().byId("idThird").setValidated(false);
			} else {
				MessageBox.show("Select either Customer or Place", {
					onClose: null
				});
				return;
			}
			if (this.takeOver) {
				this.getView().removeDependent(this.takeOver);
				this.takeOver.destroy();
				this.takeOver = null;
			}
			var taskData = this.getModel("task").getData();
			Object.getOwnPropertyNames(taskData).forEach(function (d) {
				taskData[d] = '';
			});
			this.getModel("task").setData(taskData);
			this.getModel("task").setProperty("/Fkm", "0");
			this.getModel("task").setProperty("/Fstu", "0");
			this.getModel("task").setProperty("/Tsatz", "0");
			this.getModel("task").setProperty("/Kzrz", "0");
			this.getModel("task").setProperty("/Pause", "0");
			this.getModel("task").setProperty("/Nk", "0");

		},

		onPressNo: function () {
			if (this.takeOver) {
				this.getView().removeDependent(this.takeOver);
				this.takeOver.destroy();
				this.takeOver = null;
			}
			var taskData = this.getModel("task").getData();
			Object.getOwnPropertyNames(taskData).forEach(function (d) {
				taskData[d] = '';
			});
			this.getModel("task").setData(taskData);
			this.getModel("task").setProperty("/Fkm", "0");
			this.getModel("task").setProperty("/Fstu", "0");
			this.getModel("task").setProperty("/Tsatz", "0");
			this.getModel("task").setProperty("/Kzrz", "0");
			this.getModel("task").setProperty("/Pause", "0");
			this.getModel("task").setProperty("/Nk", "0");

			//Navigating back to overview screen
			var routes = [{
				createDate: this.getView().getModel("placeHolder").getProperty("/dateWork")
			}];
			routes = JSON.stringify(routes);
			sap.ui.core.UIComponent.getRouterFor(this).navTo("worklistNav", {
				data: routes
			});
		},

		onPressOverview: function () {
			if (this.Msg) {
				this.Msg.destroy();
				this.Msg = null;
			}

			var taskData = this.getModel("task").getData();
			Object.getOwnPropertyNames(taskData).forEach(function (d) {
				taskData[d] = '';
			});
			this.getModel("task").setData(taskData);
			this.getModel("task").setProperty("/Fkm", "0");
			this.getModel("task").setProperty("/Fstu", "0");
			this.getModel("task").setProperty("/Tsatz", "0");
			this.getModel("task").setProperty("/Kzrz", "0");
			this.getModel("task").setProperty("/Pause", "0");
			this.getModel("task").setProperty("/Nk", "0");

			//Navigating back to overview screen
			// var routes = [{
			// 	createDate: this.getView().getModel("placeHolder").getProperty("/dateWork")
			// }];
			// routes = JSON.stringify(routes);
			// this.getView().getModel("DateModel").setProperty("/sDate", routes);
			// sap.ui.core.UIComponent.getRouterFor(this).navTo("worklistNav", {
			// 	data: routes
			// });
			// Refactoring
			sap.ui.core.UIComponent.getRouterFor(this).navTo("worklistNav");
			// history.go(-1);
		},

		onPressCancel: function (bCase) {
			var bTitle;
			var router = sap.ui.core.UIComponent.getRouterFor(this);
			if (router.getHashChanger().hash.split('/')[0] === 'wizardEdit') {
				bTitle = "Discard all Changes?";
			} else {
				bTitle = "Discard this Draft?";
			}
			if (!this.oPopoverCancel) {
				this.oPopoverCancel = new sap.m.Popover("oPop", {
					title: bTitle,
					showArrow: false,
					placement: "Top",
					content: new sap.m.Button({
						text: "Discard",
						press: [this.onPressCancelConfirm, this]
					}).addStyleClass("sapUiSmallMargin")
				});
			}
			this.oPopoverCancel.openBy(this.getView().byId("idCancelBtn"));
		},

		onPressCancelConfirm: function () {
			this.flagedit = false;
			var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
			if (this.oPopoverCancel) {
				this.oPopoverCancel.close();
				this.oPopoverCancel.destroy();
				this.oPopoverCancel = null;
			}
			$("#Z_W_TIMESHEET---idWizardMain--idCancelBtn").blur();
			var taskData = this.getModel("task").getData();
			Object.getOwnPropertyNames(taskData).forEach(function (d) {
				taskData[d] = '';
			});
			this.getModel("task").setData(taskData);
			this.getModel("task").setProperty("/Fkm", "0");
			this.getModel("task").setProperty("/Fstu", "0");
			this.getModel("task").setProperty("/Tsatz", "0");
			this.getModel("task").setProperty("/Kzrz", "0");
			this.getModel("task").setProperty("/Pause", "0");
			this.getModel("task").setProperty("/Nk", "0");
			//Navigating back to overview screen
			// var routes = [{
			// 	createDate: this.getView().getModel("placeHolder").getProperty("/dateWork")
			// }];
			// routes = JSON.stringify(routes);
			// this.getView().getModel("DateModel").setProperty("/sDate", routes);
			// sap.ui.core.UIComponent.getRouterFor(this).navTo("worklistNav", {
			// 	data: routes
			// });
			// Refactoring
			oRouter.navTo("worklistNav");
			// history.go(-1);
		},

		handleMessagePopoverPress: function (oEvent) {
			this.oMP.toggle(oEvent.getSource());
		},

		createMessagePopover: function () {
			this.oMP = new sap.m.MessagePopover({
				items: {
					path: "message>/",
					template: new sap.m.MessagePopoverItem({
							type: "{message>type}",
							title: "{message>message}",
							subtitle: "{message>additionalText}"
								/*,
								description: "{message>description}"*/
						})
						/*,
							sorter: new sap.ui.model.Sorter(
								{
									sPath: "{message>message}",
									vGroup: "true"
								})*/
				}
			});
			//this.oMP._oMessageView.setGroupItems(true);
			this.getView().byId("messagePopoverBtn").addDependent(this.oMP);
		},

		/*beforeMessagePopoverOpen: function(){
			if (this.oMP){
				this.oMP.getBinding("items").refesh(true);
			}
		},*/
		/**
		 * Called when the View has been rendered (so its HTML is part of the document). Post-rendering manipulations of the HTML could be done here.
		 * This hook is the same one that SAPUI5 controls get after being rendered.
		 * @memberOf com.we.timesheet.view.WizardMain
		 */
		onAfterRendering: function () {
			$("#Z_W_TIMESHEET---idWizardMain--idCancelBtn").blur();

		},

		/**
		 * Called when the Controller is destroyed. Use this one to free resources and finalize activities.
		 * @memberOf com.we.timesheet.view.WizardMain
		 */
		onExit: function () {

		},
		//On Edit functionality the update button to work dynamically. 
		// onCompleteSecondStep: function () {
		// 	var extrefdes = this.getView().byId("idExtRef").getValue().replaceAll(/[^a-zA-Z0-9]/g, "");
		// 	var extRefpsp = this.getModel("placeHolder").getProperty("/extValidation");
		// 	if (extRefpsp === true) {
		// 		if (extrefdes !== "") {
		// 			this.getView().byId("idThird").setValidated(true);
		// 		} else {
		// 			this.getView().byId("idThird").setValidated(false);
		// 		}
		// 	}
		// },

		_onEditWorkEntry: function () {
			this.flagedit = true;
			if (this.getModel("tempModel")) {
				var data = this.getModel("tempModel").getData();
				var i, oListBindData;
				// set text for Finish button
				this.getView().byId('idWizard').setFinishButtonText('Update');

				//set data for view 1
				var wbs = data.WbsElementRoot;

				this.getView().byId("idCustVal").setSelectedKey(wbs);
				this.getView().byId("pspList").setVisible(true);
				this.getView().byId("pspLastUsedList").setVisible(false);

				var aCustFilter = [];
				this.custFilter = new Filter("WbsElementRoot", FilterOperator.EQ, wbs);
				aCustFilter.push(this.custFilter);
				var oList = this.getView().byId('pspList');
				var oListBinding = oList.getBinding("items");
				oListBinding.filter(aCustFilter);
				this.getModel("placeHolder").setProperty("/psp", data.WbsElement);
				//highlighting the PSP of the work entry in the list 
				var oListItems = oList.getItems();
				for (i = 0; i < oListItems.length; i++) {
					oListBindData = oListItems[i].getBindingContext("ProjectModel").oModel.getProperty(oListItems[i].getBindingContextPath(
						"ProjectModel"));
					if (oListBindData.WbsElement === data.WbsElement) {
						oList.setSelectedItem(oListItems[i]);
						break;
					}
				}
				this.sElement = oListBindData.WbsElement;
				this.sProject = oListBindData.ProjDesc;
				this.sHeader = oListBindData.WbsElementRoot;
				this._getProjectData(this.sElement);

				this.getView().byId("idFirst").setValidated(true);

				//set data for view 2
				if (data.Ort !== "") {
					var component = sap.ui.component(sap.ui.core.Component.getOwnerIdFor(this.getView()));
					this._getProjectData(this.sElement);
					var pspOrtFilter = new Filter("WbsElementRoot", FilterOperator.EQ, wbs);
					this.getModel().read("/UsageOrtSet", {
						filters: [pspOrtFilter],
						success: function (oData) {
							this.ortModel.setData(oData.results);
							component.setModel(this.ortModel, "ortModel");
							oData.results.forEach(function (ele) {
								if (ele.OrtId === data.Ort) {
									this.getView().getModel("placeHolder").setProperty("/locationText", ele.OrtText);
								}
							}.bind(this));

						}.bind(this),
						error: function (oData) {
							console.log("Error reading UsageOrt entity");
						}
					});
					this.getView().byId('idLocSegmentedButton').setSelectedKey('idBtnOffice');
					this.getView().byId("idPanelPlace").setVisible(true);
					this.getView().getModel("placeHolder").setProperty("/locationID", data.Ort);
					//placing values Ort, Fstu, Fkm
					this.selFkm = data.Fkm;
					this.selFstu = this._convertMinsToHHMM(data.Fstu);
					this.getView().getModel("placeHolder").setProperty("/fkm", this.selFkm);
					this.getView().getModel("placeHolder").setProperty("/fstu", this.selFstu);
					this.getView().getModel("placeHolder").setProperty("/Tsatz", data.Tsatz);
					this.getView().getModel("placeHolder").setProperty("/absenceTime", this._convertMinsToHHMM(data.Kzrz));

					if ((parseInt(data.Fkm) == 0) && (parseInt(data.Fstu) == 0) && (parseInt(data.Tsatz) == 0) && (parseInt(data.Kzrz) == 0)) {
						this.getView().byId("idTravelSegmentButton").setSelectedKey("no");
						this.getView().byId("idReadings").setVisible(false);
					} else {
						this.getView().byId("idTravelSegmentButton").setSelectedKey("yes");
						this.getView().byId("idReadings").setVisible(true);
					}

				} else {
					this.getView().byId('idLocSegmentedButton').setSelectedKey('idBtnHome');
					this.getView().byId("idPanelPlace").setVisible(false);
				}

				//set data for view 3

				this.getView().getModel("placeHolder").setProperty("/dateWork", data.WorkDate);
				this.fetchOverlapping(data.WorkDate);
				this.getView().byId("TP1").setInitialFocusedDateValue(this.formatter.jsTimeFormat(data.startTime));
				var oStartTime = this.formatter.pacificTimeFormat(data.startTime);
				var oEndTime = this.formatter.pacificTimeFormat(data.endTime);

				this.getModel("placeHolder").setProperty("/start", oStartTime);
				this.getModel("placeHolder").setProperty("/end", oEndTime);
				this.getModel("placeHolder").setProperty("/pause", data.Pause);
				this.getModel("placeHolder").setProperty("/desc", data.shortText);
				this.getModel("placeHolder").setProperty("/externalrefdesc", data.ExtReference);
				this.getModel("placeHolder").setProperty("/Nk", data.Nk);
				this.getView().byId("idThird").setValidated(true);
			} else {
				var taskData = this.getModel("task").getData();
				Object.getOwnPropertyNames(taskData).forEach(function (d) {
					taskData[d] = '';
				});
				this.getModel("task").setData(taskData);
				this.getModel("task").setProperty("/Fkm", "0");
				this.getModel("task").setProperty("/Fstu", "0");
				this.getModel("task").setProperty("/Tsatz", "0");
				this.getModel("task").setProperty("/Kzrz", "0");
				this.getModel("task").setProperty("/Pause", "0");
				this.getModel("task").setProperty("/Nk", "0");

				//Navigating back to overview screen
				// var routes = [{
				// 	createDate: this.getView().getModel("placeHolder").getProperty("/dateWork")
				// }];
				// routes = JSON.stringify(routes);
				sap.ui.core.UIComponent.getRouterFor(this).navTo("worklistNav");
			}
		},

		_onCloneWorkEntry: function () {
			if (this.getModel("tempModel")) {
				var data = this.getModel("tempModel").getData();
				var i, oListBindData;

				//set data for view 1
				var wbs = data.WbsElementRoot;

				this.getView().byId("idCustVal").setSelectedKey(wbs);
				this.getView().byId("pspList").setVisible(true);
				this.getView().byId("pspLastUsedList").setVisible(false);

				var aCustFilter = [];
				this.custFilter = new Filter("WbsElementRoot", FilterOperator.EQ, wbs);
				aCustFilter.push(this.custFilter);
				var oList = this.getView().byId('pspList');
				var oListBinding = oList.getBinding("items");
				oListBinding.filter(aCustFilter);
				this.getModel("placeHolder").setProperty("/psp", data.WbsElement);
				//highlighting the PSP of the work entry in the list 
				var oListItems = oList.getItems();
				for (i = 0; i < oListItems.length; i++) {
					oListBindData = oListItems[i].getBindingContext("ProjectModel").oModel.getProperty(oListItems[i].getBindingContextPath(
						"ProjectModel"));
					if (oListBindData.WbsElement === data.WbsElement) {
						oList.setSelectedItem(oListItems[i]);
						break;
					}
				}
				this.sElement = oListBindData.WbsElement;
				this.sProject = oListBindData.ProjDesc;
				this.sHeader = oListBindData.WbsElementRoot;
				this._getProjectData(this.sElement);

				this.getView().byId("idFirst").setValidated(true);

				//set data for view 2
				if (data.Ort !== "") {
					var component = sap.ui.component(sap.ui.core.Component.getOwnerIdFor(this.getView()));
					var pspOrtFilter = new Filter("WbsElementRoot", FilterOperator.EQ, wbs);
					this.getModel().read("/UsageOrtSet", {
						filters: [pspOrtFilter],
						success: function (oData) {
							this.ortModel.setData(oData.results);
							component.setModel(this.ortModel, "ortModel");
							oData.results.forEach(function (ele) {
								if (ele.OrtId === data.Ort) {
									this.getView().getModel("placeHolder").setProperty("/locationText", ele.OrtText);
								}
							}.bind(this));

						}.bind(this),
						error: function (oData) {
							console.log("Error reading UsageOrt entity");
						}
					});
					this.getView().byId('idLocSegmentedButton').setSelectedKey('idBtnOffice');
					this.getView().byId("idPanelPlace").setVisible(true);
					this.getView().getModel("placeHolder").setProperty("/locationID", data.Ort);
					//placing values Ort, Fstu, Fkm
					this.selFkm = data.Fkm;
					this.selFstu = this._convertMinsToHHMM(data.Fstu);
					this.getView().getModel("placeHolder").setProperty("/fkm", this.selFkm);
					this.getView().getModel("placeHolder").setProperty("/fstu", this.selFstu);
					this.getView().getModel("placeHolder").setProperty("/Tsatz", data.Tsatz);
					this.getView().getModel("placeHolder").setProperty("/absenceTime", this._convertMinsToHHMM(data.Kzrz));

					if ((parseInt(data.Fkm) == 0) && (parseInt(data.Fstu) == 0) && (parseInt(data.Tsatz) == 0) && (parseInt(data.Kzrz) == 0)) {
						this.getView().byId("idTravelSegmentButton").setSelectedKey("no");
						this.getView().byId("idReadings").setVisible(false);
					} else {
						this.getView().byId("idTravelSegmentButton").setSelectedKey("yes");
						this.getView().byId("idReadings").setVisible(true);
					}
				} else {
					this.getView().byId('idLocSegmentedButton').setSelectedKey('idBtnHome');
					this.getView().byId("idPanelPlace").setVisible(false);
				}

				//set data for view 3
				this.getView().getModel("placeHolder").setProperty("/dateWork", data.WorkDate);
				this.fetchOverlapping(data.WorkDate);

				this.getView().byId("idWizard").setCurrentStep(this.getView().byId("idThird"));
			} else {
				var taskData = this.getModel("task").getData();
				Object.getOwnPropertyNames(taskData).forEach(function (d) {
					taskData[d] = '';
				});
				this.getModel("task").setData(taskData);
				this.getModel("task").setProperty("/Fkm", "0");
				this.getModel("task").setProperty("/Fstu", "0");
				this.getModel("task").setProperty("/Tsatz", "0");
				this.getModel("task").setProperty("/Kzrz", "0");
				this.getModel("task").setProperty("/Pause", "0");
				this.getModel("task").setProperty("/Nk", "0");
				//Navigating back to overview screen
				var routes = [{
					createDate: this.getView().getModel("placeHolder").getProperty("/dateWork")
				}];
				routes = JSON.stringify(routes);
				sap.ui.core.UIComponent.getRouterFor(this).navTo("worklistNav", {
					data: routes
				});
			}
		},

		/**
		 * Existing work entries for the day display table
		 */
		_setWorkEntriesFilter: function (oFocusDate) {
			var oFilteredDate = this._todaysDateFilter(oFocusDate);
			var oTableSavedEntries = this.getView().byId("idTableSavedEntries");
			oTableSavedEntries.getBinding("items").filter(oFilteredDate);
		},

		/*
		Desc: setting Exist work entries display table - Date filter for selected date - added on 27.11 for v2
		*/
		onActivateThird: function () {
			var workEntryDate = this.getView().byId("idDate").getDateValue();
			this._setWorkEntriesFilter(workEntryDate);
		},

		/**
		 * Private method
		 * Setting today's date filter on workenries
		 * Entity - WorkDate
		 */
		_todaysDateFilter: function (oDate) {
			var oFormat = sap.ui.core.format.DateFormat.getInstance({
				pattern: "yyyy-MM-dd"
			});
			return new sap.ui.model.Filter({
				path: "WorkDate",
				operator: sap.ui.model.FilterOperator.EQ,
				value1: oFormat.format(oDate)
			});
		}

	});

});