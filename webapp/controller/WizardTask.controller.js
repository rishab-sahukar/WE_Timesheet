sap.ui.define([
	"com/we/timesheet/controller/BaseController",
	"sap/ui/model/json/JSONModel",
	"sap/ui/core/format/DateFormat",
	"com/we/timesheet/model/formatter"
], function (BaseController, JSONModel, DateFormat, formatter) {
	"use strict";

	return BaseController.extend("com.we.timesheet.controller.WizardTask", {
		
		formatter: formatter,
		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.we.timesheet.view.WizardTask
		 */
		onInit: function () {
			var component = sap.ui.component(sap.ui.core.Component.getOwnerIdFor(this.getView()));
		    var router = component.getRouter();
		    router.attachRoutePatternMatched(this._onRoutePatternMatchedTask, this);
		    
		    sap.ui.getCore().attachValidationError(function(oEvent){
		    	oEvent.getParameter("element").setValueState("Error");
		    });
		    sap.ui.getCore().attachValidationSuccess(function(oEvent){
		    	oEvent.getParameter("element").setValueState("None");
		    });
		},
		
		
		_onRoutePatternMatchedTask: function() {
			
		},
		
		
		dateFormatter: DateFormat.getDateInstance({
			pattern : "yyyy-MM-dd"
		}),
		
		
		onChangeDate: function(){
			var workEntryDate = this.getView().byId("idDate").getDateValue();
			workEntryDate = this.dateFormatter.format(workEntryDate)+'T00:00:00';
			this.getModel("task").setProperty("/WorkDate",workEntryDate);
		},
		
		
		timeFormatter: DateFormat.getDateInstance({
			pattern : "PThh'H'mm'M'ss'S'"
		}),
							    
		
		onChangeStartTime: function(){
			var task = this.getModel("task");
			var tp1 = this.getView().byId("TP1").getValue();
			
			//var test1 = this.timeFormatter.format(tp1.getTimezoneOffset() * 60000);
			
			var oType = new sap.ui.model.odata.type.Time({formatOptions : "PThh'H'mm'M'ss'S'"});
			var test2 = oType.parseValue(tp1, "string");
			task.setProperty("/StartTime", test2);
		},
		
		
		onChangeEndTime: function(){
			var task = this.getModel("task");
			var tp2 = this.getView().byId("TP2").getValue();
			
			var oType = new sap.ui.model.odata.type.Time({formatOptions : "PThh'H'mm'M'ss'S'"});
			var test2 = oType.parseValue(tp2, "string");
			task.setProperty("/EndTime", test2);
		},
		
		onChangeBreak: function(){
			var breakTime = this.getView().byId("idBreak").getValue();
			var timeParts = breakTime.split(":");
			var breakTimeMin = ((parseFloat(timeParts[0]) * 60 ) + parseFloat(timeParts[1]));
			breakTimeMin = breakTimeMin.toString();
			this.getModel("task").setProperty("/Pause", breakTimeMin);
		},
		
		clearTaskview: function(){
			this.getView().byId("TP1").setValue(null);
			this.getView().byId("TP2").setValue(null);
			this.getView().byId("idBreak").setValue("");
		},
		
		/**
		 * Similar to onAfterRendering, but this hook is invoked before the controller's View is re-rendered
		 * (NOT before the first rendering! onInit() is used for that one!).
		 * @memberOf com.we.timesheet.view.WizardTask
		 */
			onBeforeRendering: function() {
				
			},

		/**
		 * Called when the View has been rendered (so its HTML is part of the document). Post-rendering manipulations of the HTML could be done here.
		 * This hook is the same one that SAPUI5 controls get after being rendered.
		 * @memberOf com.we.timesheet.view.WizardTask
		 */
			onAfterRendering: function() {
			
			}

		/**
		 * Called when the Controller is destroyed. Use this one to free resources and finalize activities.
		 * @memberOf com.we.timesheet.view.WizardTask
		 */
		//	onExit: function() {
		//
		//	}

	});

});