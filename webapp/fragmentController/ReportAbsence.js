/*eslint linebreak-style: ["error", "windows"]*/
jQuery.sap.declare("com.we.timesheet.fragmentController.ReportAbsence");

com.we.timesheet.fragmentController.ReportAbsence = {
	_oDialogContext: undefined,
	_oDialogThis: undefined,

	openReportAbsence: function (oThis) {
		this._oDialogThis = oThis;
		if (!this._oReportAbsence) {
			this._oReportAbsence = sap.ui.xmlfragment("com.we.timesheet.fragment.ReportAbsence",
				this);
			oThis.getView().addDependent(this._oReportAbsence);
		}

		this._oReportAbsence.open();
	},
	onSelectProject: function (oEvent) {
		var oProject = sap.ui.getCore().byId("idProject").getSelected();

		if (oProject == false) {
			//	sap.ui.getCore().byId("idPlace").setEnabled(false);
			sap.ui.getCore().byId("idTask").setEnabled(false);
		} else {
			//	sap.ui.getCore().byId("idPlace").setEnabled(false);
			sap.ui.getCore().byId("idTask").setEnabled(true);
		}
	},
	/*	onSelectProject: function (oEvent) {
			sap.ui.getCore().byId("idProject");
		},*/
	onPressNo: function () {
		this._oReportAbsence.close();
		this._oReportAbsence.destroy();
		this._oReportAbsence = null;
	},
	handleCalendarSelect: function (oEvent) {
		var oCalendar = oEvent.getSource();
		var aSelectedDates = oCalendar.getSelectedDates();
		var oDate;
/*		var oData = {
			selectedDates: []
		};
		if (aSelectedDates.length > 0) {
			for (var i = 0; i < aSelectedDates.length; i++) {
				oDate = aSelectedDates[i].getStartDate();
				oData.selectedDates.push({
					Date: this.oFormatYyyymmdd.format(oDate)
				});
			}
			this.oModel.setData(oData);
		} else {
			this._clearModel();
		}*/
	}

};