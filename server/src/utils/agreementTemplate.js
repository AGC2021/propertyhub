// Default rent agreement clauses, restructured from the Delhi NCR master template.
// {{placeholders}} are filled from the agreement, property, owner and tenant records.
// Admins can override this text in Settings > Agreement template.
export const DEFAULT_AGREEMENT = {
  title: 'RESIDENTIAL RENT AGREEMENT',
  subtitle: 'For {{propertyTypeLabel}}',
  sections: [
    {
      heading: 'Term, commencement and possession',
      clauses: [
        { title: 'Term', text: 'The tenancy shall begin on {{startDate}} and end on {{endDate}}, for a fixed period of {{termMonths}} months. The legal character of this arrangement shall be determined by its substance and applicable law, not merely by its title.' },
        { title: 'Possession', text: 'Physical possession shall be handed over on {{possessionDate}} after receipt of the security deposit and completion of move-in formalities. The parties shall record meter readings, keys, access cards, inventory and visible condition in the Annexures.' },
        { title: 'Renewal', text: 'There shall be no automatic renewal. Any renewal or extension must be recorded in a written instrument signed by both parties before expiry, with the revised rent, term and other terms, and with fresh stamping, registration or tenancy-authority filing wherever required.' },
      ],
    },
    {
      heading: 'Rent, payment and increase',
      clauses: [
        { title: 'Monthly rent', text: 'Monthly rent is {{monthlyRent}} ({{monthlyRentWords}} only), exclusive of the charges expressly allocated separately in this Agreement.' },
        { title: 'Due date and payment', text: 'Rent is payable in advance on or before the {{rentDueDayOrdinal}} day of each calendar month by {{paymentModes}} to the account or UPI details in Annexure A, or as notified in writing by the Landlord. Payment is treated as made when credited. Any cash payment, if exceptionally accepted, shall be acknowledged by the Landlord by signed receipt.' },
        { title: 'Part month', text: 'For a broken rental month, rent shall be calculated on a pro-rata daily basis using {{proRataBasis}}.' },
        { title: 'Rent revision', text: '{{rentRevisionText}} On renewal, any revised rent must be mutually agreed in writing. No unilateral increase is permitted except where expressly allowed by applicable law or a written term.' },
        { title: 'Tax deduction and receipts', text: 'If tax deduction at source or any other withholding is legally applicable, the Tenant shall deduct and deposit it as required and provide the relevant certificate. Each party shall comply with its own tax obligations. The Landlord shall provide rent receipts when reasonably requested.' },
      ],
    },
    {
      heading: 'Security deposit',
      clauses: [
        { title: 'Amount and receipt', text: 'The Tenant shall pay an interest-free security deposit of {{securityDeposit}} ({{securityDepositWords}} only) by {{depositMode}} on {{depositDate}}. The Landlord shall acknowledge receipt.' },
        { title: 'Purpose', text: 'The deposit is security for unpaid rent and other sums properly payable under this Agreement, and for the reasonable, evidenced cost of repairing damage caused by the Tenant beyond fair wear and tear. It shall not be treated as advance rent or adjusted against the last month’s rent unless the Landlord agrees in writing.' },
        { title: 'Refund and deductions', text: 'Within {{depositRefundDays}} days after the Tenant vacates, returns all keys and access devices and hands over vacant possession, the Landlord shall provide an itemised statement of lawful deductions with supporting bills and refund the undisputed balance by bank transfer. A reasonable provisional amount may be retained for utility bills not yet issued, with final reconciliation within {{utilityReconcileDays}} days of receipt of that bill.' },
        { title: 'No arbitrary forfeiture', text: 'The deposit shall not be forfeited automatically. Any deduction or claim must be supported by this Agreement and applicable law. Normal wear and tear, ageing and defects not caused by the Tenant are not chargeable to the Tenant.' },
      ],
    },
    {
      heading: 'Lock-in, notice and early termination',
      clauses: [
        { title: 'Lock-in', text: '{{lockInText}}' },
        { title: 'Notice after lock-in', text: 'After the lock-in period, either party may terminate by giving {{noticeDays}} days’ prior written notice, delivered by hand against acknowledgement, registered post or courier, or by email or WhatsApp to the contact details in this Agreement, with proof of delivery.' },
        { title: 'Material breach', text: 'If a party materially breaches this Agreement, the other party shall give written particulars and {{cureDays}} days to cure the breach where it is capable of cure, without prejudice to urgent legal remedies or any statutory procedure.' },
        { title: 'Landlord’s repossession', text: 'The Landlord shall not forcibly dispossess the Tenant, remove belongings, disconnect essential services or change locks except through lawful process.' },
        { title: 'Tenant’s exit', text: 'On termination or expiry, the Tenant shall remove personal belongings, settle amounts properly due, return keys and access devices, and hand over vacant possession in the condition required by this Agreement, subject to fair wear and tear.' },
      ],
    },
    {
      heading: 'Utilities, maintenance and society charges',
      clauses: [
        { title: 'Consumption charges', text: 'The Tenant shall pay actual charges for electricity, piped gas, water (where separately charged), internet, DTH and other services consumed from the possession date to the handover date, based on bills and meter readings.' },
        { title: 'Society maintenance', text: 'Monthly society, RWA or apartment maintenance{{maintenanceAmountText}} shall be paid by {{maintenanceText}}. One-time ownership charges, sinking fund, major capital expenditure and owner-specific assessments shall be paid by {{oneTimeChargesPaidBy}}, unless applicable law or society rules require otherwise.' },
        { title: 'Minor upkeep', text: 'The Tenant shall keep the Premises reasonably clean and attend to routine consumables and minor upkeep up to {{minorRepairLimit}} per incident, excluding latent defects, structural issues and ordinary wear and tear.' },
        { title: 'Major and structural repairs', text: 'The Landlord shall arrange and bear the reasonable cost of structural repairs, roof and waterproofing defects, concealed plumbing or electrical faults, and repair or replacement due to age or ordinary use, unless caused by the Tenant’s negligence, misuse or unauthorised work.' },
        { title: 'Notice of defects', text: 'The Tenant shall promptly notify the Landlord of leaks, electrical hazards, damage, pest infestation or other material defects. The Landlord shall respond within a reasonable time having regard to urgency.' },
      ],
    },
    {
      heading: 'Furniture, fixtures and condition',
      clauses: [
        { title: 'Furnishing', text: 'The Premises are let {{furnishingLabel}}. The fixtures, appliances, furniture and their condition are listed in Annexure B and acknowledged by both parties.' },
        { title: 'Care and repairs', text: 'The Tenant shall use supplied items with reasonable care and shall be responsible for loss or damage caused by negligence, misuse or wilful act of the Tenant, occupants or guests. The Landlord remains responsible for ordinary deterioration and defects not caused by the Tenant.' },
        { title: 'Alterations', text: 'No structural alteration, drilling into waterproofed areas, change of locks, painting in non-standard colours, installation affecting the external façade, or permanent fixture may be made without prior written consent of the Landlord, except minor removable items that do not damage the Premises.' },
        { title: 'Photographic record', text: 'The parties shall sign the move-in condition report in Annexure C and may attach dated photographs or videos. The record is evidence of condition at handover and not a waiver of latent defects.' },
      ],
    },
    {
      heading: 'Use, occupancy and building rules',
      clauses: [
        { title: 'Residential use', text: 'The Premises shall be used only as a private residence by the Tenant and the permitted occupants, and not for unlawful activity, paying-guest or hostel use, short-stay letting, commercial storage or business operations, unless expressly permitted in writing and by applicable law.' },
        { title: 'No subletting', text: 'The Tenant shall not sublet, license, assign or part with possession of all or any part of the Premises without prior written consent of the Landlord and any required society or authority approval.' },
        { title: 'Occupants and visitors', text: 'The Tenant shall inform the Landlord of material changes in regular occupants and comply with reasonable security, visitor, move-in and move-out procedures of the society or building.' },
        { title: 'Nuisance and prohibited items', text: 'The Tenant shall not cause nuisance, excessive noise, obstruction, damage or unlawful activity, and shall not store hazardous, explosive or prohibited substances.' },
        { title: 'Pets and smoking', text: 'Pets: {{pets}}. Smoking: {{smoking}}. Any restriction remains subject to applicable law.' },
      ],
    },
    {
      heading: 'Landlord access and inspection',
      clauses: [
        { title: 'Routine access', text: 'The Landlord or an authorised representative (including {{companyName}} as property manager, where appointed) may inspect, show the Premises to prospective tenants or buyers, or arrange repairs after at least 24 hours’ prior notice, ordinarily between {{accessFrom}} and {{accessTo}}.' },
        { title: 'Emergency', text: 'In an emergency involving risk to life, safety or serious property damage, access may be taken without prior notice where reasonably necessary, with prompt intimation to the Tenant.' },
        { title: 'Privacy', text: 'The Landlord shall respect the Tenant’s peaceful use and privacy and shall not enter for routine purposes without following the notice procedure above.' },
      ],
    },
    {
      heading: 'Documents, police verification and compliance',
      clauses: [
        { title: 'Identity documents', text: 'The Tenant shall provide the documents listed in Annexure D. Copies shall be used only for tenancy verification, legal compliance and property administration, stored securely and not disclosed except as legally required or with consent.' },
        { title: 'Police verification', text: 'The parties shall complete tenant verification and police intimation applicable to the jurisdictional police station{{policeStationText}}. The Tenant shall provide accurate information and cooperate. The acknowledgement, if issued, shall be recorded in Annexure E.' },
        { title: 'Society formalities', text: 'The parties shall cooperate with lawful RWA or society move-in registration, tenant forms, access cards, vehicle details and move-in or move-out permissions.' },
        { title: 'Authority to let', text: 'The Landlord represents that they are the owner or duly authorised to let the Premises and shall provide reasonable evidence of authority on request. The Tenant does not acquire any ownership or permanent interest in the Premises.' },
      ],
    },
    {
      heading: 'Indemnity, liability and insurance',
      clauses: [
        { title: 'Tenant responsibility', text: 'The Tenant shall be responsible for loss, injury or damage to the extent caused by the Tenant’s negligence, wilful misconduct, unlawful act or breach of this Agreement, including acts of occupants and guests.' },
        { title: 'Landlord responsibility', text: 'The Landlord shall be responsible to the extent loss or damage is caused by the Landlord’s negligence, wilful misconduct, failure to carry out the Landlord’s obligations, or defective title or authority to let.' },
        { title: 'Personal belongings', text: 'The Tenant is responsible for insuring personal belongings, if desired. The Landlord’s insurance, if any, does not cover the Tenant’s belongings.' },
      ],
    },
    {
      heading: 'Force majeure and damage to premises',
      clauses: [
        { title: 'Uninhabitable premises', text: 'If the Premises become substantially uninhabitable due to fire, flood, structural failure or another event not caused by the Tenant, the parties shall promptly discuss temporary arrangements, rent abatement where legally appropriate, repairs or termination in accordance with applicable law.' },
        { title: 'Mitigation', text: 'Each party shall take reasonable steps to reduce further loss and cooperate with insurers, authorities and repair personnel.' },
      ],
    },
    {
      heading: 'Notices, disputes and governing law',
      clauses: [
        { title: 'Notices', text: 'Notices shall be sent to the addresses, emails and mobile numbers stated in this Agreement (Landlord: {{landlordContact}}; Tenant: {{tenantContact}}). A party changing contact details shall notify the other in writing. Formal statutory notices must be served in the manner required by law.' },
        { title: 'Disputes and jurisdiction', text: 'This Agreement is governed by the laws applicable in {{state}}. The parties shall first attempt amicable resolution. Subject to any mandatory Rent Authority, Rent Court or other statutory forum, disputes shall be brought before the competent court or authority having jurisdiction over the Premises.' },
      ],
    },
    {
      heading: 'Stamping, registration and costs',
      clauses: [
        { title: 'Stamping and registration', text: 'This Agreement shall be executed on stamp paper or e-stamp of the correct value for {{state}}, and registered where registration is compulsory, with any separate tenancy-authority intimation completed as required by state law. Costs: stamp duty {{stampDuty}} paid by the {{stampDutyPaidBy}}; registration fee {{registrationFee}} paid by the {{registrationFeePaidBy}}; drafting, notary and other costs {{otherCost}} paid by the {{otherCostPaidBy}}.' },
      ],
    },
    {
      heading: 'General',
      clauses: [
        { title: 'Entire agreement', text: 'This Agreement, its special conditions and its signed annexures record the entire understanding between the parties regarding the letting of the Premises and supersede prior discussions.' },
        { title: 'Amendments', text: 'Any amendment must be in writing, signed by both parties, and stamped or registered where required.' },
        { title: 'Severability and waiver', text: 'If any provision is held invalid, the remaining provisions continue to the extent legally possible. Failure or delay in enforcing a right is not a waiver of that right.' },
        { title: 'Counterparts', text: 'The parties may sign counterparts, but each party shall receive a complete executed copy including annexures.' },
      ],
    },
  ],
};
