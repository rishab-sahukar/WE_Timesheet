/* global document */
sap.ui.define([
	"sap/ui/core/UIComponent",
	"sap/ui/Device",
	"sap/ui/model/json/JSONModel",
	"com/we/timesheet/model/models",
	"com/we/timesheet/controller/ErrorHandler",
	"com/we/timesheet/utils/WorkHoursHandler",
	"jquery.sap.global"
], function (UIComponent, Device, JSONModel, models, ErrorHandler, WorkHoursHandler, jQuery) {
	

	return UIComponent.extend("com.we.timesheet.Component", {
		oOverViewDataModel: null,
		oOverViewData: {
			"OverViewData": []
		},
		//	oApprovalModel: null,
		ApprovalData: {
			"ApprovalData": []
		},

		metadata: {
			manifest: "json"
		},

		/**
		 * The component is initialized by UI5 automatically during the startup of the app and calls the init method once.
		 * In this function, the device models are set and the router is initialized.
		 * @public
		 * @override
		 */
		init: function () {
		
			// call the base component's init function
			UIComponent.prototype.init.apply(this, arguments);

			// initialize the error handler with the component
			this._oErrorHandler = new ErrorHandler(this);

			// set the device model
			this.setModel(models.createDeviceModel(), "device");
			
			this._WHHandler = new WorkHoursHandler(this);

			var projectHeaderModel = this.getModel("CustomerModel");
			this.getModel().read("/ProjectHdrSet", {
				success: function (oData) {
					projectHeaderModel.setData({
						"Customers": oData.results
					});
					//this.setModel(projectHeaderModel, "CustomerModel");
				}.bind(this),
				error: function (oError) {
					console.log("No Project Header (customer) Data for user");
				}
			});

			var projectModel = new JSONModel();
			this.getModel().read("/ProjectSet", {
				success: function (oData) {
					projectModel.setData({
						"Projects": oData.results
					});
					this.setModel(projectModel, "ProjectModel");
				}.bind(this),
				error: function (oError) {
					console.log("No Project Data for user");
				}
			});

			var locModel = new JSONModel();
			this.getModel().read("/OrtSet", {
				success: function (oData) {
					locModel.setData(oData.results);
					locModel.setDefaultBindingMode(sap.ui.model.BindingMode.OneWay);
					this.setModel(locModel, "LocationsModel");
				}.bind(this),
				error: function () {
					console.log("No Locations available, please proceed");
				}
			});

			// create the views based on the url/hash
			this.getRouter().initialize();
			var bObserve = false;
			this.oOverviewModel = new sap.ui.model.json.JSONModel(this.oOverViewData);
			this.setModel(this.oOverviewModel, "OverViewData");
			//	this.getOwnerComponent().getModel('OverviewModel').setDefaultBindingMode('OneWay');

			//approval model
			this.oApprovalModel = new sap.ui.model.json.JSONModel(this.ApprovalData);
			this.setModel(this.oApprovalModel, "ApprovalData");

		},

		/**
		 * The component is destroyed by UI5 automatically.
		 * In this method, the ErrorHandler is destroyed.
		 * @public
		 * @override
		 */
		destroy: function () {
			this._oErrorHandler.destroy();
			// call the base component's destroy function
			UIComponent.prototype.destroy.apply(this, arguments);
		},

		/**
		 * This method can be called to determine whether the sapUiSizeCompact or sapUiSizeCozy
		 * design mode class should be set, which influences the size appearance of some controls.
		 * @public
		 * @return {string} css class, either 'sapUiSizeCompact' or 'sapUiSizeCozy' - or an empty string if no css class should be set
		 */
		getContentDensityClass: function () {
			if (this._sContentDensityClass === undefined) {
				// check whether FLP has already set the content density class; do nothing in this case
				if (jQuery(document.body).hasClass("sapUiSizeCozy") || jQuery(document.body).hasClass("sapUiSizeCompact")) {
					this._sContentDensityClass = "";
				} else if (!Device.support.touch) { // apply "compact" mode if touch is not supported
					this._sContentDensityClass = "sapUiSizeCompact";
				} else {
					// "cozy" in case of touch support; default for most sap.m controls, but needed for desktop-first controls like sap.ui.table.Table
					this._sContentDensityClass = "sapUiSizeCozy";
				}
			}
			return this._sContentDensityClass;
		},
		getWeek: function (d) {
			d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
			// Set to nearest Thursday: current date + 4 - current day number
			// Make Sunday's day number 7
			d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
			// Get first day of year
			var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
			// Calculate full weeks to nearest Thursday
			var weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
			// Return array of year and week number
			return weekNo;
			/*
						date.setHours(0, 0, 0, 0);
						date.setDate(date.getDate() + 3 - (date.getDay() + 6) % 7);
						var week1 = new Date(date.getFullYear(), 0, 4);
						return 1 + Math.round(((date.getTime() - week1.getTime()) / 86400000 - 3 + (week1.getDay() + 6) % 7) / 7);
					*/
		}

	});

});