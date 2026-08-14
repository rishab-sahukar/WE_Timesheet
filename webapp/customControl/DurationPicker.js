sap.ui.define([
	"sap/m/TimePicker",
	"sap/m/TimePickerRenderer",
	"sap/m/TimePickerSliders",
	"sap/m/StepInput",
	"sap/m/StepInputRenderer",
	"sap/m/ResponsivePopover",
	"sap/m/Button",
	"sap/ui/Device",
	"sap/m/InputBase",
	"sap/m/InputBaseRenderer",
	"sap/ui/core/IconPool"
	], function(TimePicker, TimePickerRenderer, TimePickerSliders, StepInput, StepInputRenderer, ResponsivePopover, Button, Device, InputBase, InputBaseRenderer, IconPool){
		var DurationPicker =  TimePicker.extend("com.we.timesheet.customControl.DurationPicker",{
			metadata:{
				properties:{
	
				},
				aggregation:{
					
				}	
			},
			
			renderer: function(oRm, oControl){
				TimePickerRenderer.render(oRm, oControl);
			}
		
		});
		
		DurationPicker.prototype.getIconSrc = function () {
			return IconPool.getIconURI("past");
		};
		
		
		DurationPicker.prototype._handleInputChange = function (sValue) {
			var oDate,
				sThatValue,
				bThatValue2400,
				sFormat = this.getValueFormat(),
				iIndexOfHH = sFormat.indexOf("HH"),
				iIndexOfH = sFormat.indexOf("H");

			sValue = sValue || this._$input.val();
			sThatValue = sValue;
			bThatValue2400 = TimePickerSliders._isHoursValue24(sThatValue, iIndexOfHH, iIndexOfH);
			this._bValid = true;
			if (sValue !== "") {
				//keep the oDate not changed by the 24 hrs
				oDate = this._parseValue(sValue, true);
				if (!oDate) {
					this._bValid = false;
				} else {
					// check if Formatter changed the value (it corrects some wrong inputs or known patterns)
					sValue = this._formatValue(oDate);
				}
			}
			sThatValue = this.getSupport2400() && bThatValue2400 ? "24:" + sValue.replace(/[0-9]/g, "0").slice(0, -3) : sValue;
			//instead on key stroke zeroes could be added after entering '24'
			this.updateDomValue(sThatValue);

			if (oDate) {
				// get the value in valueFormat
				sThatValue = sValue = this._formatValue(oDate, true);
			}

			this.setProperty("value", sThatValue, true); // no rerendering
			this._lastValue = sValue;
			if (this._bValid) {
				this.setProperty("dateValue", oDate, true); // no rerendering
			}

			this.fireChangeEvent(sThatValue, {valid: this._bValid});

			return true;
		};
		
		return DurationPicker;
});