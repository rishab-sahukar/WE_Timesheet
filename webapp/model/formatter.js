sap.ui.define([], function () {
	"use strict";

	return {
		getDateFormatter: function () {
			return this.oDateFormat = sap.ui.core.format.DateFormat.getDateTimeInstance({
				pattern: "EEEE, yyyy-MM-dd"
			});
		},
		sumWorkDuration: function () {
			var oWorkDuration = 0;
			var oOverviewData = this.getOwnerComponent().oOverviewModel.getData("OverViewData").OverViewData;
			oOverviewData.forEach(function (item) {
				oWorkDuration = oWorkDuration + item.TotalHours;
			});
			oWorkDuration = this.formatter.secToHHMM(oWorkDuration / 1000);
			return oWorkDuration;
		},
		sumAmount: function (oEvent) {
			var totalExpense = 0;
			var oOverviewData = this.getOwnerComponent().oOverviewModel.getData("OverViewData").OverViewData;
			oOverviewData.forEach(function (item) {
				totalExpense = totalExpense + item.TotalExpenses;
			});
			return totalExpense;
		},
		sumDistance: function () {
			var totalDistance = 0;
			var oOverviewData = this.getOwnerComponent().oOverviewModel.getData("OverViewData").OverViewData;
			oOverviewData.forEach(function (item) {
				totalDistance = totalDistance + item.TotalDistance;
			});
			return totalDistance;
		},
		sumDailyRate: function () {
			var totalDistance = 0;
			var oOverviewData = this.getOwnerComponent().oOverviewModel.getData("OverViewData").OverViewData;
			oOverviewData.forEach(function (item) {
				totalDistance = totalDistance + item.DailyRate;
			});
			return totalDistance;
		},
		sumAbsenceTime: function () {
			var ototalAbsenceTime = 0;
			var oOverviewData = this.getOwnerComponent().oOverviewModel.getData("OverViewData").OverViewData;
			oOverviewData.forEach(function (item) {
				ototalAbsenceTime = ototalAbsenceTime + item.AbsenceTime;
			});
			ototalAbsenceTime = this.formatter.secToHHMM(ototalAbsenceTime);
			return ototalAbsenceTime;
		},
		sumTravelTime: function () {
			var totalTravelTime = 0;
			var oOverviewData = this.getOwnerComponent().oOverviewModel.getData("OverViewData").OverViewData;
			oOverviewData.forEach(function (item) {
				totalTravelTime = totalTravelTime + item.TotalTravellingTime;
			});
			totalTravelTime = this.formatter.secToHHMM(totalTravelTime);
			return totalTravelTime;
		},
		sumBreak: function () {
			var oTotalBreak = 0;
			var oOverviewData = this.getOwnerComponent().oOverviewModel.getData("OverViewData").OverViewData;
			oOverviewData.forEach(function (item) {
				oTotalBreak = oTotalBreak + item.TotalBreak;
			});
			oTotalBreak = this.formatter.secToHHMM(oTotalBreak / 1000);
			return oTotalBreak;
		},

		timeFormat: function (oStartTime, oEndTime, oPauseTime) {
			if (oStartTime && oEndTime && oPauseTime) {
				var oSDate = new Date(oStartTime.ms),
					oEDate = new Date(oEndTime.ms);
				//	oPause = new Date(oPauseTime.ms);
				var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
					pattern: "HH:mm"
				});
				// RSR Bug Fixers - Time calculation s in overview not correct for breaks
				var tWorkHour = (oEndTime.ms - oStartTime.ms) / 1000;
				var breakHour = oPauseTime * 60;
				var workHour = tWorkHour - breakHour;
				workHour = this.formatter.timeDifference(workHour);
				// 
				var timeStr = timeFormat.format(new Date(oStartTime.ms + (oSDate.getTimezoneOffset() * 60000))),
					timeEnd = timeFormat.format(new Date(oEndTime.ms + (oEDate.getTimezoneOffset() * 60000)));
				//	oPause = timeFormat.format(new Date(oPauseTime.ms + (oPause.getTimezoneOffset() * 60000))); //11:00 AM //11:00 AM 
				return timeStr + ' - ' + timeEnd + ' (Work: ' + workHour + '; Break: ' + oPauseTime + 'm)';
			}
		},
		pacificTimeFormat: function (oTime) {
			var oSDate = new Date(oTime.ms);
			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm"
			});
			var timeStr = timeFormat.format(new Date(oTime.ms + (oSDate.getTimezoneOffset() * 60000)));
			return timeStr;
		},

		jsTimeFormat: function (oTime) {
			var oSDate = new Date(oTime.ms);
			var oDate = new Date(oTime.ms + (oSDate.getTimezoneOffset() * 60000));
			return oDate;
		},

		timeDifference: function (d) {
			d = Number(d);
			var h = Math.floor(d / 3600);
			var m = Math.floor(d % 3600 / 60);
			var s = Math.floor(d % 3600 % 60);
			// // RSR Bug Fixers - Time calculation s in overview not correct for breaks (Add if)
			var hDisplay = "";
			var mDisplay = "";
			if (d === 0) {
				hDisplay = h > 0 ? h + (m > 0 ? "h " : "h") : "0h";
				mDisplay = m > 0 ? m + (m === 1 ? "m, " : "m") : "";
				//	var sDisplay = s > 0 ? s + (s == 1 ? " second" : " seconds") : "";
				return hDisplay + mDisplay;
			} else {
				hDisplay = h > 0 ? h + (m > 0 ? "h " : "h") : "";
				mDisplay = m > 0 ? m + (m === 1 ? "m, " : "m") : "";
				//	var sDisplay = s > 0 ? s + (s == 1 ? " second" : " seconds") : "";
				return hDisplay + mDisplay;
			}
			// 
			/*
						if (oStartTime && oEndTime) {
							var oSDate = new Date(oStartTime.ms),
								oEDate = new Date(oEndTime.ms);

							var start = new Date(oStartTime.ms + (oSDate.getTimezoneOffset() * 60000)),
								end = new Date(oEndTime.ms + (oEDate.getTimezoneOffset() * 60000));

							var diff = end.getTime() - start.getTime();
							var hours = Math.floor(diff / 1000 / 60 / 60);
							diff -= hours * 1000 * 60 * 60;
							var minutes = Math.floor(diff / 1000 / 60);

							// If using time pickers with 24 hours format, add the below line get exact hours
							if (hours < 0)
								hours = hours + 24;

							return (hours <= 9 ? "0" : "") + hours + ":" + (minutes <= 9 ? "0" : "") + minutes;

						}
					*/
		},

		toDateTimePicker: function (value) {
			return value.getDateValue();
		},
		// export
		getOnlyDateFormatter: function () {
			return this.oDateFormat = sap.ui.core.format.DateFormat.getDateTimeInstance({
				pattern: "yyyy-MM-dd",
				strictParsing: true,
				UTC: true
			});
		},
		getPSTimeFormatter: function (ms) {
			var oSDate = new Date(ms);
			var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
				pattern: "HH:mm"
			});
			var timeStr = timeFormat.format(new Date(ms + (oSDate.getTimezoneOffset() * 60000)));
			return timeStr;
		},
		/**
		 * Rounds the number unit value to 2 digits
		 * @public
		 * @param {string} sValue the number string to be rounded
		 * @returns {string} sValue with 2 digits rounded
		 */
		numberUnit: function (sValue) {
			if (!sValue) {
				return "";
			}
			return parseFloat(sValue).toFixed(2);
		},

		timeFormatError: function (oStartTime, oEndTime) {
			if (oStartTime && oEndTime) {
				var oSDate = new Date(oStartTime.ms),
					oEDate = new Date(oEndTime.ms);
				//	oPause = new Date(oPauseTime.ms);
				var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
					pattern: "HH:mm"
				});
				var timeStr = timeFormat.format(new Date(oStartTime.ms + (oSDate.getTimezoneOffset() * 60000))),
					timeEnd = timeFormat.format(new Date(oEndTime.ms + (oEDate.getTimezoneOffset() * 60000)));
				//	oPause = timeFormat.format(new Date(oPauseTime.ms + (oPause.getTimezoneOffset() * 60000))); //11:00 AM //11:00 AM 
				return timeStr + ' - ' + timeEnd;
			}
		},
		getDateFormatterError: function (oDate) {
			var oDateFormat = sap.ui.core.format.DateFormat.getDateTimeInstance({
				pattern: "EEEE, yyyy-MM-dd"
			});
			var oErrorDate = oDateFormat.format(oDate);
			return oErrorDate;
		},

		toUTCDate: function (oDate) {
			var oUTCDate = new Date(oDate.getUTCFullYear(), oDate.getUTCMonth(), oDate.getUTCDate(),
				oDate.getUTCHours(), oDate.getUTCMinutes(), oDate.getUTCSeconds());
			return (oUTCDate);
		},

		convertMinsToHHMM: function (info) {
			if (info || info == 0) {
				var decimalTime = parseFloat(info);
				var hours = Math.floor((decimalTime / 60));
				var minutes = Math.floor((decimalTime % 60));
				if (hours < 10) {
					hours = "0" + hours;
				}
				if (minutes < 10) {
					minutes = "0" + minutes;
				}
				return (hours + ":" + minutes);
			}
		},
		//function to convert seconds to HH:MM format
		secToHHMM: function (sec) {
			sec = Number(sec);
			var h = Math.floor(sec / 3600);
			var m = Math.floor(sec % 3600 / 60);
			var hDisplay = h > 9 ? h + ":" : "0" + h + ":";
			var mDisplay = m > 9 ? m : "0" + m;
			return hDisplay + mDisplay;

		},

		// Daily rate is shown as Seconds value in export - Convert HHMMToSec
		HHMMToSec: function (value) {
			var dataSec = 0;
			if (!value) {
				value = "00:00";
			}
			var dataParts = value.split(":");
			if (dataParts[1]) {
				dataSec = ((parseFloat(dataParts[0]) * 60) + parseFloat(dataParts[1]));
			} else {
				dataSec = (parseFloat(dataParts[0]) * 60);
			}
			return dataSec;
		},

		timeFormatDelete: function (oStartTime, oEndTime, oPauseTime) {
			if (oStartTime && oEndTime && oPauseTime) {
				var oSDate = new Date(oStartTime.ms),
					oEDate = new Date(oEndTime.ms);
				//	oPause = new Date(oPauseTime.ms);
				var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
					pattern: "HH:mm"
				});
				var workHour = (oEndTime.ms - oStartTime.ms - (oPauseTime * 60000)) / 1000,
					workHour = this.timeDifference(workHour);

				//workHour = timeFormat.format(new Date(workHour + (oSDate.getTimezoneOffset() * 60000)));

				var timeStr = timeFormat.format(new Date(oStartTime.ms + (oSDate.getTimezoneOffset() * 60000))),
					timeEnd = timeFormat.format(new Date(oEndTime.ms + (oEDate.getTimezoneOffset() * 60000)));
				//	oPause = timeFormat.format(new Date(oPauseTime.ms + (oPause.getTimezoneOffset() * 60000))); //11:00 AM //11:00 AM 
				return timeStr + ' - ' + timeEnd + ' (Work: ' + workHour + '; Break: ' + oPauseTime + 'm)';
			}
		}

	};

});