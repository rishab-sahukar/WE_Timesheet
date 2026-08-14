sap.ui.define([
	"sap/ui/test/Opa5",
	"sap/ui/test/actions/Press",
	"sap/ui/test/actions/EnterText",
	"sap/ui/test/matchers/AggregationFilled",
	"sap/ui/test/matchers/Ancestor",
	"sap/ui/test/matchers/Properties"
], function (Opa5, Press, EnterText, AggregationFilled, Ancestor, Properties) {
	"use strict";

	Opa5.createPageObjects({
		onWizardStep1: {
			actions: {
				
				iClickCreateNewButton: function(){
					return this.waitFor({
						id:"idCreateNew",
						viewName:"Worklist",
						actions:new Press(),
						timeout:60,
						errorMessage:"Unable to click on Create New"
					});
				},
				
				iFindCustomerComboBox: function() {
					return this.waitFor({
						id:"idCustVal",
						viewName:"WizardMain",
						actions:new Press(),
						errorMessage:"Unable to click on dropdown of Combobox"
					});
				},
				
				iFindDesiredCustomer: function (sTitle) {
					return this.waitFor({
						id: "idCustVal",
						viewName: "WizardMain",
						matchers: new AggregationFilled({name:"items"}),
						success: function(oList){
							return this.waitFor({
								controlType: "sap.ui.core.Item",
								matchers: [
											new Ancestor(oList),
											new Properties({text: sTitle})
											],
								actions: new Press(),
								errorMessage:"The first list item is not visible to click"
							});
						},
						errorMessage: "Was not able to find the customer combobox"
					});
				},
				
				
				iClickLastUsedPSP: function (){
					return this.waitFor({
						id:"pspLastUsedList",
						viewName:"WizardMain",
						matchers: new AggregationFilled({name:"items"}),
						success:function(oList){
							return this.waitFor({
								id:oList.getItems()[0].getId(),
								controlType: "sap.m.StandardListItem",
								actions:new Press(),
								errorMessage:"Can't click on first last used PSP List Item"
							});
						},
						errorMessage:"can't find Last used PSP List"
					});
				}
				
			/*	iPressList_pspList: function () {
					return this.waitFor({
						id: "pspList",
						viewName: "WizardMain",
						actions: new Press(),
						errorMessage: "Was not able to find the control with the id pspList"
					});
				},
				iPressStandardListItem_pspListItem: function () {
					return this.waitFor({
						id: "pspListItem",
						viewName: "WizardMain",
						actions: new Press(),
						errorMessage: "Was not able to find the control with the id pspListItem"
					});
				},
				iPressList_pspLastUsedList: function () {
					return this.waitFor({
						id: "pspLastUsedList",
						viewName: "WizardMain",
						actions: new Press(),
						errorMessage: "Was not able to find the control with the id pspLastUsedList"
					});
				},
				iPressStandardListItem_pspLastUsedListItem: function () {
					return this.waitFor({
						id: "pspLastUsedListItem",
						viewName: "WizardMain",
						actions: new Press(),
						errorMessage: "Was not able to find the control with the id pspLastUsedListItem"
					});
				},
				iPressLink_MISSING_ID: function () {
					return this.waitFor({
						id: "MISSING_ID",
						viewName: "WizardMain",
						actions: new Press(),
						errorMessage: "Was not able to find the control with the id MISSING_ID"
					});
				},
				iEnterTextInput_idTxtKM: function () {
					return this.waitFor({
						id: "idTxtKM",
						viewName: "WizardMain",
						actions: new EnterText({
							text: "Text to enter in the control"
						}),
						errorMessage: "Was not able to find the control with the id idTxtKM"
					});
				},
				iEnterTextInput_idTxtRate: function () {
					return this.waitFor({
						id: "idTxtRate",
						viewName: "WizardMain",
						actions: new EnterText({
							text: "Text to enter in the control"
						}),
						errorMessage: "Was not able to find the control with the id idTxtRate"
					});
				},
				iEnterTextInput_idExp: function () {
					return this.waitFor({
						id: "idExp",
						viewName: "WizardMain",
						actions: new EnterText({
							text: "Text to enter in the control"
						}),
						errorMessage: "Was not able to find the control with the id idExp"
					});
				},
				iEnterTextTextArea_idDescr: function () {
					return this.waitFor({
						id: "idDescr",
						viewName: "WizardMain",
						actions: new EnterText({
							text: "Text to enter in the control"
						}),
						errorMessage: "Was not able to find the control with the id idDescr"
					});
				},
				iPressButton_idCancelBtn: function () {
					return this.waitFor({
						id: "idCancelBtn",
						viewName: "WizardMain",
						actions: new Press(),
						errorMessage: "Was not able to find the control with the id idCancelBtn"
					});
				},
				iPressButton_messagePopoverBtn: function () {
					return this.waitFor({
						id: "messagePopoverBtn",
						viewName: "WizardMain",
						actions: new Press(),
						errorMessage: "Was not able to find the control with the id messagePopoverBtn"
					});
				}*/
			},
			assertions: {
			/*	iDoMyAssertion: function () {
					return this.waitFor({
						id: "ControlId",
						viewName: "WizardMain",
						success: function () {
							Opa5.assert.ok(false, "Implement me");
						},
						errorMessage: "Was not able to find the control with the id ControlId"
					});
				},*/
				
				iDoSeeFirstCustomerInPSPItem: function(sTitle){
					return this.waitFor({
						id:"pspList",
						viewName: "WizardMain",
						success: function(oList){
							var selTitle = oList.getItems()[0].getTitle();
							Opa5.assert.ok(selTitle == sTitle, "Search is working");
						},
						errorMessage: "search of First list item didn't work"
					});
				},
				
				iDoSeeStep2Button: function(){
					return this.waitFor({
						controlType:"sap.m.Button",
						id:"Z_W_TIMESHEET---idWizardMain--idFirst-nextButton",
						success:function(oBtn){
							Opa5.assert.ok(true, "First step Validated");
						},
						errorMessage: "First Step Not Validated"
					});
				}
			}
		}
	});
});