/*eslint linebreak-style: ["error", "windows"]*/
jQuery.sap.declare("com.we.timesheet.fragmentController.OvertakeData");

com.we.timesheet.fragmentController.OvertakeData = {
	_oDialogContext: undefined,
	_oDialogThis: undefined,

	openOvertakeDialog: function (oThis) {
		this._oDialogThis = oThis;
		if (!this._oOvertakeDataDialog) {
			this._oOvertakeDataDialog = sap.ui.xmlfragment("com.we.timesheet.fragment.OvertakeData",
				this);
			oThis.getView().addDependent(this._oOvertakeDataDialog);
		}

		this._oOvertakeDataDialog.open();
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
		this._oOvertakeDataDialog.close();
		this._oOvertakeDataDialog.destroy();
		this._oOvertakeDataDialog = null;
	},
	onPressTakeOverData: function () {
		if (!this._oDuplicateEntry) {
			this._oDuplicateEntry = sap.ui.xmlfragment("com.we.timesheet.fragment.DuplicateEntry",
				this);
	//		this._oDialogThis().addDependent(this._oDuplicateEntry);
		}
		this._oDuplicateEntry.open();
	},
	onPressCancel: function () {
		this._oDuplicateEntry.close();
		this._oDuplicateEntry.destroy();
		this._oDuplicateEntry = null;

	}

};