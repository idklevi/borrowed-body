// Three body shapes. Speed, dash and damage multiply the balanced numbers.
export const FORMS = {
  light:    { name: 'LIGHT',    from: 1, speed: 1.22, dash: 1.25, damage: .65, swing: .85, power: 0, radius: .30, reach: 1.7, pull: .45 },
  balanced: { name: 'BALANCED', from: 4, speed: 1.00, dash: 1.00, damage: 1.0, swing: 1.0, power: 1, radius: .42, reach: 1.9, pull: .85 },
  heavy:    { name: 'HEAVY',    from: 8, speed: .73,  dash: .65,  damage: 1.5, swing: 1.35, power: 2, radius: .56, reach: 2.25, pull: 1.4 },
};
export const formOf = mass => mass >= FORMS.heavy.from ? 'heavy' : mass >= FORMS.balanced.from ? 'balanced' : 'light';
