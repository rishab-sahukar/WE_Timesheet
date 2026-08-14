sap.ui.define([
	"com/we/timesheet/controller/BaseController",
	"sap/ui/model/json/JSONModel",
	"sap/m/MessageBox"
], function (BaseController, JSONModel, MessageBox) {
	"use strict";

	return BaseController.extend("com.we.timesheet.controller.App", {

		onInit: function () {
			var oViewModel,
				fnSetAppNotBusy,
				iOriginalBusyDelay = this.getView().getBusyIndicatorDelay();

			oViewModel = new JSONModel({
				busy: true,
				delay: 0
			});
			this.setModel(oViewModel, "appView");

			fnSetAppNotBusy = function () {
				oViewModel.setProperty("/busy", false);
				oViewModel.setProperty("/delay", iOriginalBusyDelay);
			};

			// disable busy indication when the metadata is loaded and in case of errors
			this.getOwnerComponent().getModel().metadataLoaded().
			then(fnSetAppNotBusy);
			this.getOwnerComponent().getModel().attachMetadataFailed(fnSetAppNotBusy);

			// apply content density mode to root view
			this.getView().addStyleClass(this.getOwnerComponent().getContentDensityClass());
			
			var router = this.getOwnerComponent().getRouter();
			router.attachRoutePatternMatched(this._onRoutePatternMatched, this);
			
			this.getOwnerComponent().getModel().attachBatchRequestSent(this._openBusyDialog, this);
			this.getOwnerComponent().getModel().attachBatchRequestCompleted(this._closeBusyDialog, this);
		},
		
		_onRoutePatternMatched: function(oEvent){
			this._time = 0;
			//setting Timer
			this.resetTimer();
		},

		_openBusyDialog: function () {
			if (!this._oBusyDialog) {
				this._oBusyDialog = new sap.ui.xmlfragment("com.we.timesheet.fragment.BusyDialog", this);
			}
			this._oBusyDialog.open();
		},

		_closeBusyDialog: function () {
			if (this._oBusyDialog) {
				this._oBusyDialog.close();
				this._oBusyDialog.destroy(true);
				this._oBusyDialog = null;
			}
		},

		
		logout: function () {
			MessageBox.information(this.getView().getModel("i18n").getResourceBundle().getText("SessionExpiryMessage"), {
				actions: ["Refresh"],
				onClose: function () {
					window.location.reload();
				}.bind(this)
			});
			clearInterval(this.handler);
			this.handler = 0;
			this._time = 0;
		},
		
		timerIncrement: function() {
	        this._time = this._time + 1; //1 min
	        if (this._time >= 20) { // 20 minutes timeout
	            this.logout();
	        }
	    },

		resetTimer: function () {
			// Increment the idle time counter every minute.
	        this.handler = setInterval(this.timerIncrement.bind(this), 60000); // 1 min
	
	        // Zero the idle timer on mouse movement.
	        $(document).mousemove(function (e) {
	            this._time = 0;
	        }.bind(this));
	        // Zero the idle timer on key press
	        $(document).keydown(function (e) {
	            this._time = 0;
	        }.bind(this));
			
			/*var that = this;
			clearTimeout(this._time);
			this._time = setTimeout(function () {
				that.logout();
				
			}, 0.5 * 60 * 1000);*/
		}

	});

});