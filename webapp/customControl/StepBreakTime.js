sap.ui.define([
	"sap/m/TimePicker",
	"sap/m/TimePickerRenderer",
	"sap/m/DateTimeField",
	"sap/m/DateTimeFieldRenderer",
	"sap/m/StepInput",
	"sap/m/StepInputRenderer",
	"sap/m/ResponsivePopover",
	"sap/m/Button",
	"sap/ui/Device",
	"sap/m/InputBase",
	"sap/m/InputBaseRenderer",
	"sap/m/MaskInput",
	"sap/m/MaskInputRule",
	"sap/m/MaskInputRenderer",
	"sap/ui/core/IconPool"
], function (TimePicker, TimePickerRenderer, DateTimeField, DateTimeFieldRenderer, StepInput, StepInputRenderer, ResponsivePopover,
	Button, Device, InputBase, InputBaseRenderer, MaskInput, MaskInputRule, MaskInputRenderer, IconPool) {
	var StepBreakTime = StepInput.extend("com.we.timesheet.customControl.StepBreakTime", {
		metadata: {
			properties: {
				minValue: {
					type: "string",
					group: "Data",
					defaultValue: "0",
					bindable: "bindable"
				}

			},
			aggregation: {

			}
		},

		getValue: function () {
			return this._getInput().getValue();
		},

		setValue: function (oValue) {
			this._getInput().setValue(oValue);
		},

		_change: function (oEvent) {
			this._sOldValue = this.getValue();
			this.setValue(this._getDefaultValue(this._getInput().getValue(), this.getMax(), this.getMin()));
			if (this._sOldValue !== this.getValue() && !this._isButtonFocused()) {
				this.fireChange({
					value: this.getValue()
				});
			}
		},

		onBeforeRendering: function () {
			var fMin = this.getMin(),
				fMax = this.getMax(),
				vValue = this.getValue(),
				vMinValue = this.getMinValue();
				bEditable = this.getEditable();
			this._getInput().setValue(vValue);

			//this._getInput().setValue(this._getFormatedValue(vValue));
			//this._getInput().setValueState(this.getValueState());
			//this._getInput().setTooltip(this.getTooltip());
			this._getOrCreateDecrementButton().setVisible(bEditable);
			this._getOrCreateIncrementButton().setVisible(bEditable);
			this._disableButtons(vMinValue, fMax, fMin);
			this.$().unbind(Device.browser.firefox ? "DOMMouseScroll" : "mousewheel", this._onmousewheel);
		},

		renderer: function (oRm, oControl) {
			StepInputRenderer.render(oRm, oControl);
		}

	});

	var TimePickerInput = InputBase.extend("com.we.timesheet.customControl.TimePickerInput", {
		renderer: function (oRm, oControl) {
			InputBaseRenderer.render(oRm, oControl);
		}

	});

	StepBreakTime.prototype._getInput = function () {
		if (!this.getAggregation("_input")) {
			var oTimeInput = new TimePickerInput({
				id: this.getId() + "-input",
				placeholder: "HH:mm"
			});
			this.setAggregation("_input", oTimeInput);
		}
		return this.getAggregation("_input");
	};

	StepInput.prototype._handleButtonPress = function (isPlusButton) {
		var oNewValue = this._calculateNewValue(1, isPlusButton);

		this._btndown = undefined;
		this.setValue(oNewValue.value);
		this.setMinValue(oNewValue.displayValue);

		if (this._sOldValue !== this.getValue()) {
			this._verifyValue();
			this.fireChange({
				value: this.getValue()
			});
		}

		// Return the focus on the main element
		this.$().focus();

		return this;
	};
	

	StepBreakTime.prototype._calculateNewValue = function (stepMultiplier, isIncreasing) {
		var fStep = this.getStep(),
			fMax = this.getMax(),
			fMin = this.getMin(),
			fRealValue = this.getAggregation("_input").getValue(),
			fRealMins = this.convertHHmmToMin(fRealValue),
			//	fInputValue = parseFloat(this._getDefaultValue(this._getInput().getValue(), fMax, fMin)),
			iSign = isIncreasing ? 1 : -1,

			fResultMins = fRealMins + (iSign * fStep),

			fDisplayValueResult = fResultMins,
			fValueResult = this.convertMinsToHHmm(fResultMins);

		// if there is a maxValue set, check if the calculated value is bigger
		// and if so set the calculated value to the max one
		if (this._isNumericLike(fMax) && fResultMins >= fMax) {
			fValueResult = fMax;
			fValueResult = this.convertMinsToHHmm(fMax);
		}

		// if there is a minValue set, check if the calculated value is less
		// and if so set the calculated value to the min one
		if (this._isNumericLike(fMin) && fResultMins <= fMin) {
			fValueResult = fMin;
			fValueResult = this.convertMinsToHHmm(fMin);
		}

		//added extra call to _disableButtons method
		this._disableButtons(fDisplayValueResult, fMax, fMin);
		return {
			value: fValueResult,
			displayValue: fDisplayValueResult
		};
	};

	StepBreakTime.prototype.convertHHmmToMin = function (time) {
		var min = 0;
		if (time === "" || time === "0") {
			time = "00:00";
		}
		var minParts = time.split(":");
		if (minParts[1]) {
			min = ((parseFloat(minParts[0]) * 60) + parseFloat(minParts[1]));
		} else {
			min = (parseFloat(minParts[0]) * 60);
		}
		return min;
	};

	StepBreakTime.prototype.convertMinsToHHmm = function (mins) {
		var minsInt = parseInt(mins, 10);
		var hh = Math.floor(minsInt / 60);
		hh = (hh < 10) ? ("0" + hh) : hh;
		var mm = minsInt % 60;
		mm = (mm < 10) ? ("0" + mm) : mm;

		return hh + ":" + mm;
	};

	return StepBreakTime;
});