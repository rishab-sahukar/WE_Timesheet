sap.ui.define([
	"com/we/timesheet/controller/BaseController",
	"sap/m/MessageBox",
	"sap/ui/model/Filter",
	"sap/ui/model/FilterOperator",
	"sap/ui/model/json/JSONModel"
], function (BaseController, MessageBox, Filter, FilterOperator, JSONModel) {
	"use strict";

	return BaseController.extend("com.we.timesheet.controller.WizardSecond", {
		
		locModel: new JSONModel(),
		/**
		 * Called when a controller is instantiated and its View controls (if available) are already created.
		 * Can be used to modify the View before it is displayed, to bind event handlers and do other one-time initialization.
		 * @memberOf com.we.timesheet.view.WizardSecond
		 */
		onInit: function () {
			var component = sap.ui.component(sap.ui.core.Component.getOwnerIdFor(this.getView()));
		    var router = component.getRouter();
			router.attachRoutePatternMatched(this._onRoutePatternMatchedPlace, this);
			component.getModel().read("/OrtSet",{
					success: function(oData){
						this.locModel.setData(oData.results);
						this.locModel.setDefaultBindingMode(sap.ui.model.BindingMode.OneWay);
						this.getView().setModel(this.locModel, "loc");
					}.bind(this),
					error: function(){
						MessageBox.warning("No Locations available, please proceed",{
						onClose:null
						});
					}
			});
		},
		
		_onRoutePatternMatchedPlace: function () {
			if(this.detailPlace){
					//this.getView().byId("idPanelPlace").destroyItems();
					this.getView().removeDependent(this.detailPlace);
					this.detailPlace.destroy();
					delete this.detailPlace;
			}
			this.getView().byId("idLocSegmentedButton").setSelectedKey("idBtnHome");
		},
		
		onChangePlace: function(oEvent) {
			if(this.detailPlace){
					//this.getView().byId("idPanelPlace").destroyItems();
					this.getView().removeDependent(this.detailPlace);
					this.detailPlace.destroy();
					delete this.detailPlace;
			}
			var selBtn = oEvent.getParameter('item').getKey();
			if(selBtn === "idBtnOffice"){
				if(!this.detailPlace){
					this.detailPlace = sap.ui.xmlfragment(this.getView().getId(), "com.we.timesheet.fragment.PlaceOffice", this);        
					this.getView().addDependent(this.detailPlace);
				}
			}
			else if (selBtn === "idBtnCust"){
				if(!this.detailPlace){
					this.detailPlace = sap.ui.xmlfragment(this.getView().getId(), "com.we.timesheet.fragment.PlaceCustomer", this);        
					this.getView().addDependent(this.detailPlace);
				}
			}
	
			this.getView().byId("idPanelPlace").insertContent(this.detailPlace);
		},
		
		
		onSelectingLocation: function(oEvent){
			var sVal = oEvent.getParameter("value");
			if (sVal){
				var component = sap.ui.component(sap.ui.core.Component.getOwnerIdFor(this.getView()));
				var ortArray = component.getModel("ortModel").getData();
				var i;
				for (i=0; i<ortArray.length; i++)
				{
					if (ortArray[i].OrtId === sVal)
					{
						break;
					}
				}
				this.getView().byId("idTxtKM").setValue(ortArray[i].Fkm);
				this.getView().byId("idTxtTime").setValue(ortArray[i].FStu);
			}
			else {
				this.byId("idTravelSegmentButton").setSelectedKey("no");
				this.byId("idReadings").setVisible(false);
			}
			
		},
		
		
		onChangeTravel: function(oEvent){
			if ((this.byId("idOff").getValue()) !== "")
			{
				var selKey = oEvent.getParameter("item").getKey();
				if (selKey === "yes"){
					this.byId("idReadings").setVisible(true);
				}
				else if (selKey === "no"){
					this.byId("idReadings").setVisible(false);
				}
			}
			else 
			{	
				if (oEvent.getParameter("item").getKey() === "yes"){
					this.byId("idTravelSegmentButton").setSelectedKey("no");
					var bCompact = !!this.getView().$().closest(".sapUiSizeCompact").length;
					MessageBox.warning("Please Select a Location",{
						onClose: null,
						styleClass: bCompact ? "sapUiSizeCompact" : ""
					});   
				}               
			}
			
		},
		
		onPressLocationsDisplay: function(){
			//var that = this;
			if (!this.ort)
			{
				this.ort = sap.ui.xmlfragment(this.getView().getId(), "com.we.timesheet.fragment.LocationsDisplay", this);        
				this.getView().addDependent(this.ort);
				this.ort.open();
			}
		},
		
		handleCloseLocations: function(){
			if (this.ort){
				this.getView().removeDependent(this.ort);
				this.ort.destroy();
				delete this.ort;
			}
		},
		
		handleConfirmLocations: function(oEvent){
			var sValue = oEvent.getParameter("selectedItem");
			var sOrtId = sValue.oBindingContexts.loc.getModel().getProperty(sValue.oBindingContexts.loc.sPath).OrtId;
			var sFkm = sValue.oBindingContexts.loc.getModel().getProperty(sValue.oBindingContexts.loc.sPath).Fkm;
			var sFstu = sValue.oBindingContexts.loc.getModel().getProperty(sValue.oBindingContexts.loc.sPath).Fstu;
			//setting the selected values
			this.getView().byId("idOff").setValue(sOrtId);
			this.getView().byId("idTxtKM").setValue(sFkm);
			this.getView().byId("idTxtTime").setValue(sFstu);
			//destroying the LocationsDisplay fragment
			this.ort.destroy();
			delete this.ort;
		},
		
		handleSearchLocations: function(oEvent){
			var sValue = oEvent.getParameter("value");
			var oFilter = new Filter("OrtText", sap.ui.model.FilterOperator.Contains, sValue);
			var oBinding = oEvent.getSource().getBinding("items");
			oBinding.filter([oFilter]);
		}
		
		
		
		/**
		 * Similar to onAfterRendering, but this hook is invoked before the controller's View is re-rendered
		 * (NOT before the first rendering! onInit() is used for that one!).
		 * @memberOf com.we.timesheet.view.WizardSecond
		 */
		//	onBeforeRendering: function() {
		//
		//	},

		/**
		 * Called when the View has been rendered (so its HTML is part of the document). Post-rendering manipulations of the HTML could be done here.
		 * This hook is the same one that SAPUI5 controls get after being rendered.
		 * @memberOf com.we.timesheet.view.WizardSecond
		 */
		//	onAfterRendering: function() {
		//
		//	},

		/**
		 * Called when the Controller is destroyed. Use this one to free resources and finalize activities.
		 * @memberOf com.we.timesheet.view.WizardSecond
		 */
		//	onExit: function() {
		//
		//	}

	});

});