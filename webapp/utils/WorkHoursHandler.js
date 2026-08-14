sap.ui.define([
	"sap/ui/base/Object",
	"com/we/timesheet/model/formatter"
	], function(UI5Object, formatter){
	
	return UI5Object.extend("com.we.timesheet.utils.WorkHoursHandler", {
		
		formatter: formatter,
		
		constructor: function(oComponent){
			this._oComponent = oComponent;
		},
		
		timeFormat: function (oStartTime, oEndTime, oPauseTime) {
			if (oStartTime && oEndTime && oPauseTime) {
				var oSDate = new Date(oStartTime.ms),
					oEDate = new Date(oEndTime.ms);
				//	oPause = new Date(oPauseTime.ms);
				var timeFormat = sap.ui.core.format.DateFormat.getTimeInstance({
					pattern: "HH:mm"
				});
				var workHour = (oEndTime.ms - oStartTime.ms)/1000;
				workHour = this.formatter.timeDifference(workHour);
				
				var timeStr = timeFormat.format(new Date(oStartTime.ms + (oSDate.getTimezoneOffset() * 60000))),
					timeEnd = timeFormat.format(new Date(oEndTime.ms + (oEDate.getTimezoneOffset() * 60000))); 
				return timeStr + ' - ' + timeEnd + ' (Work: ' + workHour + '; Break: ' + oPauseTime + 'm)';
			}
		}
	});
});