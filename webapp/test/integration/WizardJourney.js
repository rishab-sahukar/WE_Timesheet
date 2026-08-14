/*global QUnit*/

sap.ui.define([
	"sap/ui/test/opaQunit",
	"./pages/WizardStep1"
], function (opaTest) {
	"use strict";

	QUnit.module("New work entry creation");

	opaTest("Simple entry", function (Given, When, Then) {
		// Arrangements
		Given.iLaunchMyWebapp();

		// Actions
		When.onWizardStep1.iClickCreateNewButton();                   
		When.onWizardStep1.iFindCustomerComboBox();
		When.onWizardStep1.iFindDesiredCustomer("Global Fiori Timesheet-WIN");

		// Assertions
		Then.onWizardStep1.iDoSeeFirstCustomerInPSPItem("Global Fiori Timesheet-WIN");
	});


/*	opaTest("Last Used PSP entry", function(Given, When, Then){
		//Arrangements
		Given.iLaunchMyWebapp();
		
		//Actions
		When.onWizardStep1.iClickCreateNewButton();  
		When.onWizardStep1.iClickLastUsedPSP();
		
		//Asertions
		Then.onWizardStep1.iDoSeeStep2Button();                         
	});*/
});