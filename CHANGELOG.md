# Changelog

## 0.1.2

- Replace hard-coded TEAL/RED/AMBER/GREEN colors with skin tokens (skin.primary, skin.amber, skin.teal, skin.muted) for themable design
- Update ring color logic to use skin tokens with graduated ranges (low=amber, mid=teal, high=muted)
- Replace climate card color from TEAL to skin.primary
- Update action row default color from TEAL to skin.primary
- Test expectations updated to match skin token names

## 0.1.1

- Ring size increased from `size.disc * 1.6` to `size.disc * 2` for better label clearance; `ring_text_size` reduced from `size.name * 1.05` to `size.name * 0.86`.
- Test expectations updated: `ring_size` = 80dp, `ring_text_size` ≈ 13.76dp.
