sap.ui.define([
	"com/we/timesheet/controller/BaseController",
	"sap/ui/model/json/JSONModel",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/m/MessageBox"
], function (BaseController, JSONModel, Filter, FilterOperator, MessageBox) {
	"use strict";

	return BaseController.extend("com.we.timesheet.controller.WizardCustomer", {
		oStorage: jQuery.sap.storage(jQuery.sap.storage.Type.local),
		arr:[],
		custFilter: null,
		billableFilter: null,
		sCust: null,
		ortModel: new JSONModel(),
		lastUsed: new JSONModel(),
		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.we.timesheet.view.WizardCustomer
		 */
		onInit: function() {
			var component = sap.ui.component(sap.ui.core.Component.getOwnerIdFor(this.getView()));
		    var router = component.getRouter();
			router.attachRoutePatternMatched(this._onRoutePatternMatchedCustomer, this);
			component.setModel(this.lastUsed, "LastPSP");
		},
		
		
		_onRoutePatternMatchedCustomer: function() {
			this.custFilter = null;
			this.billableFilter = null;
			this.sCust = null;
			this.getView().byId("idCustVal").setSelectedKey("");
			this.getView().byId("idbill").setSelectedKey("none"); 
			this.getView().byId("idbill").setSelectedButton("none");
			this.getView().byId("pspList").getBinding("items").filter([]);
			this.getView().byId("pspList").removeSelections(true);
	
		},


		onSelectingCustomer: function(oEvent){
			this.getView().byId("idbill").setSelectedButton("none");
		
			
			var aCustFilter = [];
			this.sCust = this.getView().byId("idCustVal").getSelectedKey();
			this.custFilter = new Filter("HeaderId", FilterOperator.EQ, this.sCust);
			if (this.sCust !== null){
			/*	if(this.billableFilter != null){
					aCustFilter = new Filter({
						filters: [this.CustFilter, this.billableFilter],
						and: true
					});
				}
				else {
					aCustFilter = new Filter({
						filters: [this.custFilter],
						and: true
					});
				}*/
				aCustFilter.push(this.custFilter);
				var oList = this.getView().byId("pspList");
				var oItems = oList.getBinding("items");
				oItems.filter(aCustFilter);
			}
			else {
				var bCompact = !!this.getView().$().closest(".sapUiSizeCompact").length;
				MessageBox.error(
					"Please select  customer/project Header",
					{
						styleClass: bCompact ? "sapUiSizeCompact" : ""
					}
				);
			}
			
		},
		
		onChangeBillable: function( oEvent ){
			var aBillFilter = [];
			if (this.sCust !== null){
				
				var selType = oEvent.getParameter('item').getText();
				if (selType == "Billable"){
					this.billableFilter = new Filter("Billable", FilterOperator.EQ, true);
				}
				else if (selType == "Non-Billable"){
					this.billableFilter = new Filter("Billable", FilterOperator.EQ, false);
				}
				if (this.custFilter !== null){
					aBillFilter = new Filter({
						filters: [this.billableFilter, this.custFilter],
						and: true
					});
				}
				else {
					aBillFilter = new Filter({
						filters:[this.BillableFilter],
						and: true
					});
				}
					
				var oList = this.getView().byId("pspList");
				var oItems = oList.getBinding("items");
				oItems.filter([aBillFilter]);
			}
			else {
				this.getView().byId("idbill").setSelectedKey("none"); 
				this.getView().byId("idbill").setSelectedButton("none");
				var bCompact = !!this.getView().$().closest(".sapUiSizeCompact").length;
				MessageBox.error(
					"Please select  customer/project Header",
					{
						styleClass: bCompact ? "sapUiSizeCompact" : ""
					}
				);
			}
			
		},
		
		onSelectPSP: function (oEvent){
			
			var component = sap.ui.component(sap.ui.core.Component.getOwnerIdFor(this.getView()));
			var selItem = oEvent.getParameter("listItem");
			var selData = selItem.oBindingContexts.undefined.oModel.getProperty(selItem.oBindingContexts.undefined.sPath);
			this.getModel("task").setProperty("/WbsElement", selData.WbsElement);
			
			var pspOrtFilter = new Filter("ProjectHeaderId", FilterOperator.EQ, selData.HeaderId);
			this.getModel().read("/UsageOrtSet",{
				filters: [pspOrtFilter],
				success: function(oData){
					this.ortModel.setData(oData.results);
					component.setModel(this.ortModel, "ortModel");
				}.bind(this),
				error: function(oData){
					console.log("Error reading UsageOrt entity");
				}
			});
		},


		/**
		 * Similar to onAfterRendering, but this hook is invoked before the controller's View is re-rendered
		 * (NOT before the first rendering! onInit() is used for that one!).
		 * @memberOf com.we.timesheet.view.WizardCustomer
		 */
			onBeforeRendering: function() {
			
			}

		/**
		 * Called when the View has been rendered (so its HTML is part of the document). Post-rendering manipulations of the HTML could be done here.
		 * This hook is the same one that SAPUI5 controls get after being rendered.
		 * @memberOf com.we.timesheet.view.WizardCustomer
		 */
		//	onAfterRendering: function() {
		//
		//	},

		/**
		 * Called when the Controller is destroyed. Use this one to free resources and finalize activities.
		 * @memberOf com.we.timesheet.view.WizardCustomer
		 */
		//	onExit: function() {
		//
		//	}

	});

});