; A function handed over to be called later is used, though no call expression names it:
; addEventListener("click", handleClick), setTimeout(checkStep2, 500), [].map(normalizeKey).
(call_expression
  arguments: (arguments (identifier) @name)) @reference.callback

; A function set as a handler or a value: el.onclick = cancelBoxBuilder, const f = handleTouchEnd.
(assignment_expression
  right: (identifier) @name) @reference.assigned

; A function set as a property's value: { onClose: cancelEdit }.
(pair
  value: (identifier) @name) @reference.assigned
