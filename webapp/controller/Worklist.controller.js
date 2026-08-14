/*global location history */
sap.ui.define([
	"com/we/timesheet/controller/BaseController",
	"sap/ui/model/json/JSONModel",
	"com/we/timesheet/model/formatter",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator", "sap/ui/unified/DateTypeRange", "sap/m/MessageToast", "sap/ui/core/util/Export",
	"sap/ui/core/util/ExportTypeCSV", "sap/ui/core/Fragment"
], function (BaseController, JSONModel, formatter, Filter, FilterOperator, DateTypeRange, MessageToast, Export, ExportTypeCSV, Fragment) {
	"use strict";

	return BaseController.extend("com.we.timesheet.controller.Worklist", {

		formatter: formatter,
		tappedDate: null,
		/* =========================================================== */
		/* lifecycle methods                                           */
		/* =========================================================== */

		/**
		 * Called when the worklist controller is instantiated.
		 * @public
		 */
		onInit: function () {
			var component = sap.ui.component(sap.ui.core.Component.getOwnerIdFor(this.getView()));
			this._oComponent = component;
			var tempModel = new JSONModel();
			component.setModel(tempModel, "tempModel");
			this.getRouter().attachRoutePatternMatched(this.onRouteMatched, this);
		},

		onRouteMatched: function (oEvent) {
			BaseController._AppStart = true;

			//Clearing Existing work entries display table
			var oTableSavedEntries = this.getView().byId("idTableSavedEntries");
			if (oTableSavedEntries) {
				oTableSavedEntries.getBinding("items").filter([]);
			}

			var date = new Date();
			var cal = this.getView().byId("calendar");
			//get legends for week interval
			var dateInc;
			if (oEvent.getParameter("name") == "worklist") {
				date.setDate(date.getDate() - (date.getDay() - 1));
				cal.setStartDate(date);
				//var oFocusDate = cal._getFocusedDate()._oUDate.oDate;
				// Getting focus date from the default calender
				var oFocusDate = cal._getFocusedDate().toLocalJSDate();
				for (dateInc = 0; dateInc < 5; dateInc++) {
					var dateW = new Date();
					dateW.setDate(date.getDate() + dateInc);
					if (dateW.getDate() != oFocusDate.getDate()) {
						this._setWorklist(dateW);
					}
				}
				this._setWorklist(oFocusDate);
			}
			if (oEvent.getParameter("name") == "worklistNav") {
				//Refactoring
				var selDate = this.getOwnerComponent().getModel("DateModel").getProperty("/selectedDate");
				// if the worklistNav had null value when refresh i will direct to current date - Solution for Bookmark of URL
				if (!selDate) {
					date.setDate(date.getDate() - (date.getDay() - 1));
					cal.setStartDate(date);
					// Getting focus date from the default calender
					var oFocusDate = cal._getFocusedDate().toLocalJSDate();
					for (dateInc = 0; dateInc < 5; dateInc++) {
						var dateW = new Date();
						dateW.setDate(date.getDate() + dateInc);
						if (dateW.getDate() != oFocusDate.getDate()) {
							this._setWorklist(dateW);
						}
					}
					this._setWorklist(oFocusDate);
				} else {
					selDate = new Date(selDate);
					cal.removeAllSelectedDates();
					// re-initializing selDate to date variable for created date
					date = new Date(selDate);
					cal.addSelectedDate(new sap.ui.unified.DateRange({
						startDate: selDate //new Date(selDate)
					}));
					//when interval is changed , set the date according to the iterval
					date.setDate(selDate.getDate() - (selDate.getDay() - 1));
					cal.setStartDate(date);
					this._setWorklist(selDate);
				}
			}
		},
		handleButtonPress: function (oEvent) {
			var oButton = oEvent.getSource();
			if (oButton.getProperty("icon") == "sap-icon://copy") {
				this.onPressCopy(oEvent);
			} else {
				// create menu only once
				if (!this._menu) {
					this._menu = sap.ui.xmlfragment(
						"com.we.timesheet.fragment.EventingList",
						this
					);
					this.getView().addDependent(this._menu);

				}
				sap.ui.getCore().byId("idMenuItemEdit").setBindingContext(oEvent.getSource().getBindingContext());
				sap.ui.getCore().byId("idMenuItemDelete").setBindingContext(oEvent.getSource().getBindingContext());
				sap.ui.getCore().byId("idMenuItemCopy").setBindingContext(oEvent.getSource().getBindingContext());
				var eDock = sap.ui.core.Popup.Dock;
				this._menu.open(this._bKeyboard, oButton, eDock.BeginTop, eDock.BeginBottom, oButton);
			}
		},

		_setWorklist: function (oFocusDate) {
			//set table header
			this._setTableHeader(oFocusDate);
			if (sap.ui.Device.system.phone === true) {
				var that = this;
				//		this.getView().byId("idWorklistTable").removeColumn(3);
				this.getView().byId("idWorklistTable").removeColumn(2);
				//		this.getView().byId("idWorklistTableTemplate").removeCell(3);
				this.getView().byId("idWorklistTableTemplate").removeCell(2);
				this.getView().byId("idWorklistTableTemplate").removeCell(1);
				this.getView().byId("idWorklistTableTemplate").addCell(new sap.m.Button({
					icon: {
						path: "Submitted",
						formatter: function (Submitted) {
							var icon1;

							if (Submitted === true) {
								icon1 = "sap-icon://copy";
								return icon1;
							} else {
								icon1 = "sap-icon://overflow";
								return icon1;
							}
						}
					},
					press: [that.handleButtonPress, this]
						//	formatter : {path: 'Submitted' , formatter:'.getIcon'}
				}));
			}
			var oTable = this.getView().byId('idWorklistTable');
			oTable.unbindItems(); //for better performance
			var filteredDate = this._todaysDateFilter(oFocusDate);
			this.getView().getModel().read("/WorkEntrySet", {
				filters: [filteredDate],
				urlParameters: {
					"$expand": "Project"
				},
				success: function (oData, response) {
					var oWorklistModel = new sap.ui.model.json.JSONModel(oData);
					this.getView().byId('idWorklistTable').setModel(oWorklistModel);

					oTable.bindAggregation("items", {
						path: "/results",
						template: this.getView().byId("idWorklistTableTemplate").clone(),
						templateShareable: true
					});

					/*	if (oData.results.length > 0) {
							oTable.bindAggregation("items", {
								path: "/results",
								template: this.getView().byId("idWorklistTableTemplate").clone(),
								templateShareable: true
							});
						} else {
							oTable.removeAllItems();
						}*/
					this._legendDisplay(oData, oFocusDate);
				}.bind(this),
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
		},

		onPressOverwrite: function (oEvent) {
			this.openOvertakeDialog(this);
		},
		onReportAbsence: function (oEvent) {
			this.openReportAbsence(this);
		},

		// onBtnNewPress: function (oEvent) {
		// 	var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
		// 	oRouter.navTo("wizard", {
		// 		sDate: this.tappedDate
		// 	});
		// },
		// Refactoring
		onBtnNewPress: function (oEvent) {
			var sDate = this.tappedDate;
			this.getOwnerComponent().getModel("DateModel").setProperty("/selectedDate", sDate);
			var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
			oRouter.navTo("wizard");
		},

		onPressEdit: function (oEvent) {
			var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
			/*	var context = oEvent.getSource().getBindingContext();
				var oBindingContext = context.getObject();*/
			var context = oEvent.getSource().getBindingContext();
			var oBindingContext;
			if (context) {
				oBindingContext = context.getObject();
			} else {
				//			oBindingContext = oEvent.getSource().oBindingContexts.undefined;

				var oContext = sap.ui.getCore().byId("idMenuItemEdit").oBindingContexts.undefined;
				var oModel = oContext.getModel();
				var sPath = oContext.sPath;
				oBindingContext = oModel.getProperty(sPath);
			}
			var data = {
				RowNo: oBindingContext.RowNo,
				startTime: oBindingContext.StartTime,
				endTime: oBindingContext.EndTime,
				ExtReference: oBindingContext.ExtReference,
				shortText: oBindingContext.ShortText,
				WorkDate: this.formatter.toUTCDate(oBindingContext.WorkDate),
				WbsElement: oBindingContext.WbsElement,
				WbsElementRoot: oBindingContext.Project.WbsElementRoot,
				Pause: oBindingContext.Pause,
				Ort: oBindingContext.Ort,
				Fkm: oBindingContext.Fkm,
				Fstu: oBindingContext.Fstu,
				Tsatz: oBindingContext.Tsatz,
				Kzrz: oBindingContext.Kzrz,
				Nk: oBindingContext.Nk
			};

			this.getModel("tempModel").setData(data);
			oRouter.navTo("wizardEdit");
		},
		/**
		 * Event handler for navigating back.
		 * We navigate back in the browser historz
		 * @public
		 */
		onNavBack: function () {
			history.go(-1);
		},

		onIntervalChange: function (oEvent) {
			this.getView().byId("idProgressInd").setVisible(false);
			var oDate = oEvent.getSource().getStartDate();
			var cal = this.getView().byId("calendar");
			cal.removeAllSelectedDates();
			cal.addSelectedDate(new sap.ui.unified.DateRange({
				startDate: oDate //new Date(selDate)
			}));
			this._setWorklist(oDate);
			//on changing weeks but not tapping the date, createNew entry should take the selected date as dateWork
			this.tappedDate = oDate.toString();
		},
		onTapOnDate: function (oEvent) {
			var oDate = oEvent.getSource().getAggregation('selectedDates')[0].getProperty('startDate');
			this.getView().byId("idProgressInd").setVisible(false);
			this._setWorklist(oDate);
			this.tappedDate = oDate.toString();
		},
		_todaysDateFilter: function (oDate) {
			/*	var localTime = oDate.getTime();
						var localOffset = oDate.getTimezoneOffset() * 60000;
						var oNewDate = new Date(localTime - localOffset);*/
			var oFormat = sap.ui.core.format.DateFormat.getInstance({
				pattern: "yyyy-MM-dd"
			});

			return new sap.ui.model.Filter({
				path: "WorkDate",
				operator: sap.ui.model.FilterOperator.EQ,
				value1: oFormat.format(oDate)
			});
		},
		_setTableHeader: function (oDate) {
			var oFormatDate = this.formatter.getDateFormatter().format(oDate);
			this.getView().byId('idTask').setText(oFormatDate);
			this.getView().byId("idPageTitle").setTitle("Week" + " " + this.getOwnerComponent().getWeek(oDate));

		},
		onPressDelete: function (oEvent) {
			/*var context = oEvent.getSource().getBindingContext();
			var oBindingContext = context.getObject();*/
			var context = oEvent.getSource().getBindingContext();
			var oBindingContext;
			if (context) {
				oBindingContext = context.getObject();
			} else {
				var oContext = sap.ui.getCore().byId("idMenuItemEdit").oBindingContexts.undefined;
				var oModel = oContext.getModel();
				var sPath = oContext.sPath;
				oBindingContext = oModel.getProperty(sPath);
			}
			if (!this._oDeleteEntry) {
				this._oDeleteEntry = sap.ui.xmlfragment("com.we.timesheet.fragment.DeleteEntry",
					this);
				this.getView().addDependent(this._oDeleteEntry);
			}
			var oTaskModel = new sap.ui.model.json.JSONModel(oBindingContext);
			sap.ui.getCore().byId("idDeleteData").setModel(oTaskModel);
			sap.ui.getCore().byId("idWorkText").setText(oBindingContext.ShortText);

			//calling WorkHours Handler for obtaining work hours
			sap.ui.getCore().byId("idWorkFrom").setText(this._oComponent._WHHandler.timeFormat(oBindingContext.StartTime, oBindingContext.EndTime,
				oBindingContext.Pause));

			this._oDeleteEntry.open();

		},
		onPressDeleteEntry: function (oEvent) {
			var oTimesheetEntry = sap.ui.getCore().byId("idDeleteData").getModel().getData();
			var that = this;
			var oRowNumb = oTimesheetEntry.RowNo;
			var oWorkdate = oTimesheetEntry.WorkDate;
			this.getView().getModel().remove("/WorkEntrySet('" + oRowNumb + "')", {
				context: oRowNumb,
				success: function (oData, response) {
					MessageToast.show("Deleted");
					that._setWorklist(oWorkdate);
					that.onPressCancel();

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

		},
		onPressCancel: function () {
			this._oDeleteEntry.close();
			this._oDeleteEntry.destroy();
			this._oDeleteEntry = null;

		},
		onPressNoError: function () {
			this._oErrorLog.close();
			this._oErrorLog.destroy();
			this._oErrorLog = null;

		},
		onSubmitCancelD: function () {
			this._oSubmitData.close();
			this._oSubmitData.destroy();
			this._oSubmitData = null;

		},

		onEmailToSupport: function () {
			var destEmail = "support-timesheet@westernacher.com";
			var data = sap.ui.getCore().byId("idTableError").getModel('ErrorLog').getData();
			var error = [];
			var i;
			for (i = 0; i < data.length; i++) {
				error.push(data[i].Description);

			}

			var i;
			var table =
				"<div style='overflow: hidden;'><div style='width: 50%; float: left;'><table style='border-collapse: collapse;'><tbody><tr><th style='border: 1px solid black; text-align: left;'>Reporting Item</th><th style='border: 1px solid black; text-align: left;'>Value</th></tr>";
			var aTableData = sap.ui.getCore().byId("idTableError").getModel('ErrorLog').getData();
			var sEmailSubject = "Error(s) while submitting timesheet";
			var sBody = "Hello Support Team, \n\n" + "Unfortunately my time sheet could not be processed due to the following reason(s):\n\n";
			//	sBody += "\n";
			// Loop through table data and, \nb\nuild the output for the rest of the email body
			aTableData.forEach(function (oModel) {
				var oModelData = oModel;
				var oWorkDate = this.formatter.getDateFormatterError(oModelData.WorkDate),
					sStatus = oModelData.Description;
				sBody += "Activity type: " + oModelData.ActType + "         " + "\n" + "Description: " + sStatus + "\n" + "Work Date: " +
					oWorkDate + "\n" + "PSP Element: " + oModelData.WbsElement + "\n" +
					"Duration: " + this.convertMsToTime(oModel.StartTime.ms) + " - " + this.convertMsToTime(oModel.EndTime.ms) + "\n" + "\n";
			}.bind(this));

			sBody += "Thanks.";
			// Open email client window and prepopulate with info
			sap.m.URLHelper.triggerEmail(destEmail, sEmailSubject, sBody);

			this.onPressNoError();
		},

		onSubmitConf: function (oEvent) {
			var oID = oEvent.getSource().getId();
			var oSubmittedFilter = new sap.ui.model.Filter({
				path: "Submitted",
				operator: sap.ui.model.FilterOperator.EQ,
				value1: "false"
			});
			this.getOwnerComponent().oOverviewModel.getData("OverViewData").OverViewData = [];
			this.getView().getModel().read("/WorkEntrySet", {
				filters: [oSubmittedFilter],
				success: function (oData, response) {

					for (var i = 0, len = oData.results.length; i < len; i++) {
						/* read all the entries for a particular date and push into Overview model 
						and later delete those entries from the original model i.e. oData.results*/
						if (oData.results.length > 0) {
							var oUnsubmittedDate = oData.results[0].WorkDate.getDate();
							var oDailyData = oData.results.filter(function (obj) {
								return obj.WorkDate.getDate() === oUnsubmittedDate;
							});
							//deleting those entries from odata
							this._overview(oDailyData, oData.results[0].WorkDate);
							oData.results = oData.results.filter(function (obj) {
								return obj.WorkDate.getDate() !== oUnsubmittedDate;
							});
						}

					}
					if (oID.includes("idSubmitData") == true) {
						if (!this._oSubmitData) {
							this._oSubmitData = sap.ui.xmlfragment("com.we.timesheet.fragment.SubmitData",
								this);
							this.getView().addDependent(this._oSubmitData);
						}
						/*	sap.ui.getCore().byId("idTableSubmit").setVisibleRowCount(this.getOwnerComponent().oOverviewModel.getData("OverViewData").OverViewData
								.length);*/
						if (this.getOwnerComponent().oOverviewModel.getData("OverViewData").OverViewData
							.length > 0) {
							sap.ui.getCore().byId("idSubmitConf").setVisible(true);
							sap.ui.getCore().byId("idCancelConf").setText('Cancel');
							sap.ui.getCore().byId("idCancelConf").setActiveIcon("sap-icon://cancel");
							sap.ui.getCore().byId("idCancelConf").setIcon("sap-icon://cancel");
						}
						this._oSubmitData.open();
					}
					if (oID.includes("download") == true) {
						this.onDataExport();
					}
				}.bind(this),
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
		},
		onSubmit: function () {
			var that = this;
			this.getView().getModel().callFunction("/ZTSH_Submit_WorkEntrys", {
				success: function (oData, response) {
					if (oData.results[0].RCode === 0) {
						MessageToast.show("Submitted successfully");

						var cal = that.getView().byId("calendar"),
							oWorkDate = cal._getFocusedDate()._oUDate.oDate;
						that._setWorklist(oWorkDate);
						that.getOwnerComponent().oOverviewModel.getData("OverViewData").OverViewData = [];
						that.getOwnerComponent().oApprovalModel.getData("ApprovalData").ApprovalData = [];
					} else {
						if (!that._oErrorLog) {
							that._oErrorLog = sap.ui.xmlfragment("com.we.timesheet.fragment.ErrorLog",
								that);
							that.getView().addDependent(that._oErrorLog);
						}
						var oErrorModel = new sap.ui.model.json.JSONModel(oData.results);
						sap.ui.getCore().byId("idTableError").setVisibleRowCount(oData.results.length);
						sap.ui.getCore().byId("idTableError").setModel(oErrorModel, "ErrorLog");
						that._oErrorLog.open();
					}
					that.onSubmitCancelD();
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
		},

		_legendDisplay: function (oData, oDate) {
			var that = this,
				t2 = 0,
				totalHour = 0;

			//for overview
			this.getOwnerComponent().oOverviewModel.setDefaultBindingMode('OneWay');

			if (oData.results.length > 0) {
				//				var oWorkDate = this.formatter.getOnlyDateFormatter().format(oDate);
				oData.results.forEach(function (item) {
					var work1 = Number(item.WorkDuration);
					t2 = work1 + t2;
				});

				if (t2 !== 0)
					totalHour = that.formatter.timeDifference(t2);

				//set scale of Progress indicator
				switch (true) {
				case (14400 < t2 && t2 < 28800):
					var oSpecialDate = that._getSpecialDate(oDate);
					that.getView().byId("calendar").removeSpecialDate(oSpecialDate);
					that.getView().byId("idProgressInd").setVisible(true);
					that.getView().byId("idProgressInd").setState("Warning");
					that.getView().byId("idProgressInd").setPercentValue((t2 * 100) / (8 * 3600));
					that.getView().byId("idProgressInd").setDisplayValue(totalHour + " of 8 hours");
					that.getView().byId("idProgressText").setText("Please note: You entered less than 8 hours for this day.");
					that.getView().byId("calendar").addSpecialDate(new DateTypeRange({
						startDate: new Date(oDate),
						type: "Type02",
						tooltip: "Worked for less than 8 hour"
					}));

					break;
				case (t2 === 28800):
					oSpecialDate = that._getSpecialDate(oDate);
					that.getView().byId("calendar").removeSpecialDate(oSpecialDate);
					that.getView().byId("calendar").addSpecialDate(new DateTypeRange({
						startDate: new Date(oDate),
						type: "Type08",
						tooltip: "Worked for 8 hours"
					}));
					that.getView().byId("idProgressInd").setVisible(true);
					that.getView().byId("idProgressInd").setState("Success");
					that.getView().byId("idProgressInd").setPercentValue((t2 * 100) / (8 * 3600));
					that.getView().byId("idProgressInd").setDisplayValue(totalHour);
					that.getView().byId('idProgressText').setText('');
					/*	if (t2 > 28800) {
							that.getView().byId('idProgressText').setText('You have worked extra hours for the day.');
						} else if (t2 === 28800) {
							that.getView().byId('idProgressText').setText('');
						}*/
					break;
				case (0 < t2 && t2 <= 14400):
					oSpecialDate = that._getSpecialDate(oDate);
					that.getView().byId("calendar").removeSpecialDate(oSpecialDate);
					that.getView().byId("idProgressInd").setVisible(true);
					that.getView().byId("idProgressInd").setState("Error");
					that.getView().byId("idProgressInd").setPercentValue((t2 * 100) / (8 * 3600));
					that.getView().byId("idProgressInd").setDisplayValue(totalHour + " of 8 hours");
					that.getView().byId("idProgressText").setText("Please note: You entered less than 8 hours for this day.");
					that.getView().byId("calendar").addSpecialDate(new DateTypeRange({
						startDate: new Date(oDate),
						type: "Type03",
						tooltip: "Worked for less than 8 hours"
					}));
					break;
				case (t2 > 28800):
					oSpecialDate = that._getSpecialDate(oDate);
					that.getView().byId("calendar").removeSpecialDate(oSpecialDate);
					that.getView().byId("calendar").addSpecialDate(new DateTypeRange({
						startDate: new Date(oDate),
						type: "Type08",
						tooltip: "Worked for more then 8 hours"
					}));
					that.getView().byId("idProgressInd").setVisible(true);
					that.getView().byId("idProgressInd").setState("Success");
					that.getView().byId("idProgressInd").setPercentValue((t2 * 100) / (8 * 3600));
					that.getView().byId("idProgressInd").setDisplayValue(totalHour);
					that.getView().byId('idProgressText').setText("Please note:You have worked extra hours for the day.");
					break;
					// RSR bug fixers - No work time - No entry in the calander
				case (t2 === 0):
					oSpecialDate = that._getSpecialDate(oDate);
					that.getView().byId("calendar").removeSpecialDate(oSpecialDate);
					that.getView().byId("idProgressInd").setVisible(true);
					that.getView().byId("idProgressInd").setState("Error");
					that.getView().byId("idProgressInd").setPercentValue((t2 * 100) / (8 * 3600));
					that.getView().byId("idProgressInd").setDisplayValue(totalHour + " of 8 hours");
					that.getView().byId("idProgressText").setText("Please note: You entered less than 8 hours for this day.");
					that.getView().byId("calendar").addSpecialDate(new DateTypeRange({
						startDate: new Date(oDate),
						type: "Type03",
						tooltip: "Worked for less than 8 hours"
					}));
					break;
					// 
				}
			} else {
				oSpecialDate = this._getSpecialDate(oDate);
				this.getView().byId("calendar").removeSpecialDate(oSpecialDate);
				this.getView().byId("idProgressInd").setVisible(false);
				this.getView().byId("idProgressText").setText("No entries found.");
				this.getView().byId("calendar").addSpecialDate(new DateTypeRange({
					startDate: new Date(oDate),
					type: "Type03", //06
					tooltip: "Not Worked"
				}));
			}
		},
		_overview: function (oDailyData, oDate) {
			var that = this,
				t2 = 0,
				totalHour = 0,
				totalDistance = 0,
				totalTravellingTime = 0,
				oExpenses = 0,
				oPause = 0,
				oDailyRate = 0,
				oAbsenceTimeSum = 0,
				checkIfExists = false;
			var oWorkDate = that.formatter.getOnlyDateFormatter().format(oDate);
			this.getOwnerComponent().oOverviewModel.setDefaultBindingMode('OneWay');

			//	var oUTCDate = this.formatter.toUTCDate(oDate);

			//	var oWorkedDate = this.formatter.getDateFormatter().format(oUTCDate);
			//OverViewData - comprehensive data
			var oOverview = this.getOwnerComponent().oOverviewModel.getData().OverViewData;
			var oApprovalData = this.getOwnerComponent().oApprovalModel.getData().ApprovalData;
			if (oDailyData.length > 0) {
				oDailyData.forEach(function (item) {
					var work1 = Number(item.WorkDuration);
					t2 = work1 + t2;

					var dist = Number(item.Fkm);
					totalDistance = dist + totalDistance;

					var time = Number(item.Fstu);
					totalTravellingTime = totalTravellingTime + time;

					var expense = Number(item.Nk);
					oExpenses = oExpenses + expense;

					var vBreak = Number(item.Pause);
					oPause = oPause + vBreak;

					var vDailyRate = Number(item.Tsatz);
					oDailyRate = oDailyRate + vDailyRate;

					var vAbsenceTime = Number(item.Kzrz);
					oAbsenceTimeSum = oAbsenceTimeSum + vAbsenceTime;
					//for download
					//oWorkDate = that.formatter.getOnlyDateFormatter().format(item.WorkDate);
					var oController = sap.ui.controller("com.we.timesheet.controller.Worklist");

					var timeStr = oController.formatter.getPSTimeFormatter(item.StartTime.ms);
					var timeEnd = oController.formatter.getPSTimeFormatter(item.EndTime.ms);
					var oBreak = oController.formatter.getPSTimeFormatter(item.Pause * 60000);
					var oTimeDiff = oController.formatter.getPSTimeFormatter(Number(item.WorkDuration) * 1000);
					var oTravelDur = oController.formatter.getPSTimeFormatter(item.Fstu * 60000);
					var oADailyRate = oController.formatter.secToHHMM(item.Tsatz * 60);
					var oAbsenceTime = oController.formatter.secToHHMM(item.Kzrz * 60);
					var oAExpense = item.Nk;

					//item.EndTime.ms - item.StartTime.ms; item.Kzrz * 60000
					//var oTimeDiff = oWorkDuration/60; /// oController.formatter.getPSTimeFormatter(oWorkDuration);
					//var oTimeDiff = oController.formatter.getPSTimeFormatter(oWorkDuration);

					var checkIfRowExists = false;
					var arr = that.getOwnerComponent().oApprovalModel.getData().ApprovalData;
					for (var i = 0; i < arr.length; i++) {
						if (arr[i].RowNo === item.RowNo)
							checkIfRowExists = true;
					}
					if (!checkIfRowExists) {
						oApprovalData.push({
							RowNo: item.RowNo,
							WorkDate: oWorkDate,
							ExtReference: item.ExtReference,
							ShortText: item.ShortText,
							WbsElement: item.WbsElement,
							StartTime: timeStr,
							EndTime: timeEnd,
							WorkDuration: oTimeDiff,
							Break: oBreak,
							Distance: item.Fkm,
							Duration: oTravelDur,
							AbsenceTime: oAbsenceTime,
							DailyRate: oADailyRate,
							Expense: oAExpense

						});
					}
				});

				//totalTravellingTime = that.formatter.timeDifference(totalTravellingTime * 60);
				//totalTravellingTime = that.formatter.getPSTimeFormatter(totalTravellingTime * 60000);
				//oPause = that.formatter.getPSTimeFormatter(oPause * 60000);
				//oAbsenceTimeSum = that.formatter.getPSTimeFormatter(oAbsenceTimeSum * 60000);
				totalTravellingTime = (totalTravellingTime * 60);
				oPause = (oPause * 60000);
				oAbsenceTimeSum = oAbsenceTimeSum * 60;
				if (t2 !== 0)
					totalHour = (t2 * 1000);
				//totalHour = that.formatter.getPSTimeFormatter(t2 * 1000);
				//totalHour = that.formatter.timeDifference(t2);

				if (!checkIfExists) {
					oOverview.push({
						WorkDate: oWorkDate,
						TotalHours: totalHour,
						TotalDistance: totalDistance,
						TotalTravellingTime: totalTravellingTime,
						TotalExpenses: oExpenses,
						TotalBreak: oPause,
						DailyRate: oDailyRate,
						AbsenceTime: oAbsenceTimeSum
					});
				}

			}
		},
		formatStyle: function (Submitted) {
			if (Submitted === true) {
				return "lightgray";
			} else {
				return "white";
			}
		},
		getVisible: function (Submitted) {
			if (Submitted === false) {
				return true;
			} else {
				return false;
			}
		},
		getIcon: function (Submitted) {
			if (sap.ui.Device.system.combi === true) {
				return "sap-icon://edit";
			} else {
				//	this.getView().byId("idObjTemplate").addStyleClass("rowClass");
				return "sap-icon://overflow";

			}
		},
		/*		lookup: function (oWorkedDate) {
					var arr = this.getOwnerComponent().oOverviewModel.getData().OverViewData;
					for (var i = 0, len = arr.length; i < len; i++) {
						if (arr[i].WorkDate === oWorkedDate)
							return true;
					}
					return false;
				},
				lookupRow: function (RowNo) {
					//	var checkIfRowExists = false;
					var arr = this.getOwnerComponent().oApprovalModel.getData().ApprovalData;
					for (var i = 0; i < arr.length; i++) {
						if (arr[i].RowNo === RowNo)
							return true;
					}
					return false;

				},*/
		_getSpecialDate: function (oInpDateRange) {
			var oCalendar = this.getView().byId("calendar");

			//Step 1: get all special dates in calendar
			var aSpecialDates = oCalendar.getSpecialDates();

			//Step 2: Check if this input date is part of any special date.
			// if found then return that special date
			var oReturnSpecialDate;

			for (var i in aSpecialDates) {
				//We cannot do direct comparision on dates...as Special dates contain time stamps
				//but selected date has no time stamp. (If you are create special date without time stamps....then compare the date object directly)
				// So compare only the date, month and year fields
				var oInpStartDate = oInpDateRange;
				var oSpecialStartDate = aSpecialDates[i].getProperty('startDate');
				if (oInpStartDate.getDate() === oSpecialStartDate.getDate() && oInpStartDate.getMonth() === oSpecialStartDate.getMonth() &&
					oInpStartDate.getFullYear() === oSpecialStartDate.getFullYear()) {

					oReturnSpecialDate = aSpecialDates[i];

					break;
				}
			}
			//	this.getView().byId("calendar").removeSpecialDate(oReturnSpecialDate);
			return oReturnSpecialDate;
		},

		onPressCopy: function (oEvent) {
			var oRouter = sap.ui.core.UIComponent.getRouterFor(this);
			var context = oEvent.getSource().getBindingContext();
			var oBindingContext;
			if (context) {
				oBindingContext = context.getObject();
			} else {
				var oContext = sap.ui.getCore().byId("idMenuItemEdit").oBindingContexts.undefined;
				var oModel = oContext.getModel();
				var sPath = oContext.sPath;
				oBindingContext = oModel.getProperty(sPath);
			}
			var data = {
				RowNo: oBindingContext.RowNo,
				startTime: oBindingContext.StartTime,
				endTime: oBindingContext.EndTime,
				ExtReference: oBindingContext.ExtReference,
				shortText: oBindingContext.ShortText,
				WorkDate: this.formatter.toUTCDate(oBindingContext.WorkDate),
				WbsElement: oBindingContext.WbsElement,
				WbsElementRoot: oBindingContext.Project.WbsElementRoot,
				Pause: oBindingContext.Pause,
				Ort: oBindingContext.Ort,
				Fkm: oBindingContext.Fkm,
				Fstu: oBindingContext.Fstu,
				Tsatz: oBindingContext.Tsatz,
				Kzrz: oBindingContext.Kzrz
			};

			this.getModel("tempModel").setData(data);
			oRouter.navTo("wizardClone");

			/*	if (!this.cloneOption) {
					this.cloneOption = sap.ui.xmlfragment(this.getView().getId(), "com.we.timesheet.fragment.CloneOptions",
						this);
					this.getView().addDependent(this.cloneOption);
					this.cloneOption.open();
					
				}*/
		},

		handleCloseCloneOption: function () {
			if (this.cloneOption) {
				this.getView().removeDependent(this.cloneOption);
				this.cloneOption.destroy();
				delete this.cloneOption;
			}
		},

		onDataExport: sap.m.Table.prototype.exportData || function () {
			var oController = sap.ui.controller("com.we.timesheet.controller.Worklist");
			var oModel = this.getOwnerComponent().oApprovalModel; //this.getOwnerComponent().oOverviewModel.getData("OverViewData"); //sap.ui.getCore().getModel("oModel");
			var sCurrentLang = sap.ui.getCore().getConfiguration().getLanguage().split("-")[0];
			var sSeparatorCharacter = sCurrentLang === "de" ? ";" : ",";
			var oExport = new sap.ui.core.util.Export({
				exportType: new sap.ui.core.util.ExportTypeCSV({
					separatorChar: sSeparatorCharacter
				}),

				models: oModel,

				rows: {
					path: "/ApprovalData"
				},
				columns: [{
					name: "Date",
					template: {
						content: "{WorkDate}"
					}
				}, {
					name: "External Reference",
					template: {
						content: "{ExtReference}"
					}
				}, {
					name: "Description",
					template: {
						content: "{ShortText}"
					}
				}, {
					name: "Project",
					template: {
						content: "{WbsElement}"
					}
				}, {
					name: "Start Time",
					template: {
						content: "{StartTime}"
					}
				}, {
					name: "End Time",
					template: {
						content: "{EndTime}"
					}
				}, {
					name: "Work Duration",
					template: {
						content: "{WorkDuration}"
					}
				}, {
					name: "Break",
					template: {
						content: "{Break}"
					}
				}, {
					name: "Travel Distance(km/miles)",
					template: {
						content: "{Distance}"
					}
				}, {
					name: "Travel Time",
					template: {
						content: "{Duration}"
					}
				}, {
					name: "Daily Rate",
					template: {
						content: {
							parts: ["DailyRate"],
							formatter: function (DailyRate) {
								// Daily rate is shown as Seconds value in export - Convert HHMMToSec 
								var sec = oController.formatter.HHMMToSec(DailyRate);
								return " " + sec;
							}
						}
					}
				}, , {
					name: "Absence Time",
					template: {
						content: {
							parts: ["AbsenceTime"],
							formatter: function (value) {
								return " " + value;
							}
						}
					}
				}, {
					name: "Expenses",
					template: {
						content: "{Expense}"
					}
				}]
			});
			//	console.log(oExport);
			oExport.saveFile("Approval").always(function () {
				this.destroy();
			});
			/*	oExport.saveFile().catch(function (oError) {

				}).then(function () {
					oExport.destroy();
				});*/
		},
		// RSR Bug fixers - Location popup in overview has issues
		locationlinkPressed: function (oEvent) {
			var oContext = oEvent.getSource().getBindingContext().getObject();
			if (!this._oListPopover) {
				this._oListPopover = sap.ui.xmlfragment("com.we.timesheet.fragment.LocationDetails", this);
				this.getView().addDependent(this._oListPopover);
			}
			//content
			sap.ui.getCore().byId("idTravelDistance").setText(oContext.Fkm);
			sap.ui.getCore().byId("idExpenses").setText(oContext.Nk);
			sap.ui.getCore().byId("idDailyRate").setText(oContext.Tsatz);
			sap.ui.getCore().byId("idAbsenceTime").setText(this.formatter.convertMinsToHHMM(oContext.Kzrz));
			sap.ui.getCore().byId("idTravelTime").setText(this.formatter.convertMinsToHHMM(oContext.Fstu));
			this._oListPopover.openBy(oEvent.getSource());
		},
		onPopoverClosePress: function () {
			this._oListPopover.close();
			this._oListPopover.destroy();
			this._oListPopover = null;
		}
	});
});