*** Settings ***
Documentation       Browser acceptance checks for the offline city guides.
Library             SeleniumLibrary
Library             Collections
Library             OperatingSystem
Library             String
Suite Setup         Open TripRadar
Suite Teardown      Close All Browsers
Test Setup          Fresh Page

*** Variables ***
${BROWSER}         chrome
${APP_URL}         ${EMPTY}

*** Test Cases ***
Barcelona Lunch Includes The Exact Boundary
    [Tags]    AC-01
    Input Text    id=city    Barcelona
    Click Button    css=#city-form button
    Element Text Should Be    id=origin    Exploring from Plaça de Catalunya
    Set Filters    Restaurants    10    0
    ${actual}=    Visible Place Names
    Sort List    ${actual}
    ${expected}=    Create List    Market Kitchen    Olive Table
    Lists Should Be Equal    ${actual}    ${expected}
    Click Button    css=button[aria-label="Details for Market Kitchen"]
    Element Text Should Be    id=dialog-title    Market Kitchen
    Element Should Contain    id=dialog-body    10,000 m

Compare Two Restaurants And Choose One
    [Tags]    use-case-2
    Set Filters    Restaurants    10    0
    Click Button    css=button[data-toggle="olive"]
    Click Button    css=button[data-toggle="market"]
    Click Button    id=open-compare
    Element Should Contain    css=table.comparison    Olive Table
    Element Should Contain    css=table.comparison    Market Kitchen
    Click Button    css=#modal button[data-detail="market"]
    Click Button    css=#modal button[data-choose="market"]
    Element Text Should Be    id=chosen    Your choice: Market Kitchen

One Hundred Predefined Searches
    [Tags]    AC-01
    ${raw}=    Get File    ${CURDIR}/search-cases.json    encoding=UTF-8
    ${cases}=    Evaluate    json.loads($raw)    modules=json
    Length Should Be    ${cases}    100
    ${exact}=    Set Variable    ${0}
    FOR    ${case}    IN    @{cases}
        Set Filters    ${case}[category]    ${case}[radius]    ${case}[rating]
        ${actual}=    Visible Place Names
        ${expected}=    Set Variable    ${case}[expected]
        # Every expected name is independently known to be in range.
        # Any extra card fails immediately, even if the overall score exceeds 99%.
        FOR    ${name}    IN    @{actual}
            List Should Contain Value    ${expected}    ${name}    Unexpected place in case ${case}
        END
        IF    $actual == $expected
            ${exact}=    Evaluate    $exact + 1
        ELSE
            Log    Expected ${expected}, found ${actual} for ${case}    WARN
        END
    END
    Log To Console    Exact ranked results: ${exact}/100
    Should Be True    $exact >= 99    Only ${exact}/100 exact matches

Switch Cities After Choosing A Lisbon Restaurant
    Search City    Lisboa, Portugal
    Title Should Be    TripRadar | Explore Lisbon
    Element Text Should Be    id=origin    Exploring from Rossio Square
    Set Filters    Restaurants    5    4.5
    Place Names Should Be    Tile Table    Quay Kitchen
    Click Button    css=button[data-toggle="tile-table"]
    Click Button    css=button[data-toggle="quay-kitchen"]
    Click Button    id=open-compare
    Element Should Contain    id=dialog-body    Distances are measured from Rossio Square.
    Element Should Contain    css=table.comparison    5,000 m
    Click Button    css=#modal button[data-detail="quay-kitchen"]
    Element Should Contain    id=dialog-body    From Rossio Square
    Click Button    css=#modal button[data-choose="quay-kitchen"]
    Search City    Lisbon
    Element Text Should Be    id=chosen    Your choice: Quay Kitchen
    Element Text Should Be    id=nav-count    2
    Search City    Madrid, Spain
    Title Should Be    TripRadar | Explore Madrid
    Element Text Should Be    id=origin    Exploring from Puerta del Sol
    Radio Button Should Be Set To    category    Restaurants
    Element Text Should Be    id=radius-value    5 km
    List Selection Should Be    id=rating    4.5+ stars
    Place Names Should Be    Saffron Counter    Plaza Oven
    Element Should Not Be Visible    id=chosen
    Element Should Not Be Visible    id=tray
    Element Text Should Be    id=nav-count    0
    Click Button    css=button[aria-label="Details for Plaza Oven"]
    Element Should Contain    id=dialog-body    From Puerta del Sol
    Element Should Contain    id=dialog-body    3,000 m

Recover From An Unsupported City
    Element Text Should Be    id=destination    Barcelona
    Click Element    id=city
    Page Should Contain Element    css=#city-list [role="option"][data-guide="lisbon"]
    Search City    Atlantis
    Element Text Should Be    id=result-count    No matching destination
    Element Should Not Be Visible    css=.hero
    Page Should Not Contain Element    css=#cards .card
    Page Should Contain Element    css=button[data-city="barcelona"]
    Page Should Contain Element    css=button[data-city="lisbon"]
    Click Button    css=button[data-city="madrid"]
    Element Text Should Be    id=destination    Madrid
    Set Filters    Stays    5    0
    Place Names Should Be    Casa del Hilo    Patio Luz

Widen An Empty Restaurant Search To Ten Kilometres
    [Tags]    widen
    Set Filters    Restaurants    5    0
    Element Text Should Be    id=result-count    0 places within 5 km
    Element Text Should Be    css=#cards .empty h3    No places match these filters
    Capture Page Screenshot    empty-at-5-km.png
    Click Button    Widen to 10 km
    Element Text Should Be    id=radius-value    10 km
    Radio Button Should Be Set To    category    Restaurants
    List Selection Should Be    id=rating    Any rating
    Place Names Should Be    Olive Table    Market Kitchen
    Element Text Should Be    id=result-count    2 places within 10 km
    Capture Page Screenshot    restaurants-after-widening.png

Widen Keeps A Nondefault Rating
    [Tags]    widen
    Set Filters    Restaurants    5    4.7
    Click Button    Widen to 10 km
    List Selection Should Be    id=rating    4.7+ stars
    Place Names Should Be    Olive Table

Offer Widening Only When It Can Reveal Results
    [Tags]    widen
    Set Filters    Restaurants    5    4.9
    Element Text Should Be    id=result-count    0 places within 5 km
    Page Should Not Contain Button    Widen to 10 km
    Set Filters    Restaurants    15    4.9
    Element Text Should Be    id=result-count    0 places within 15 km
    Page Should Not Contain Button    Widen to 10 km
    Search City    Atlantis
    Element Text Should Be    id=result-count    No matching destination
    Page Should Not Contain Button    Widen to 10 km

Reset From Empty Results Restores All Defaults
    [Tags]    regression
    Set Filters    Restaurants    5    4.7
    Click Button    css=#cards button[data-action="reset"]
    Radio Button Should Be Set To    category    All places
    Element Text Should Be    id=radius-value    10 km
    List Selection Should Be    id=rating    Any rating
    Element Text Should Be    id=result-count    7 places within 10 km
    Place Names Should Be    Mosaic Terrace    Olive Table    Casa Lino    Gothic Passage    Market Kitchen    Patio Azul    Fountain Gardens

Walking Time Appears On Cards Details And Comparison
    [Tags]    AC-03
    Set Filters    Restaurants    10    0
    Place Names Should Be    Olive Table    Market Kitchen
    Element Text Should Be    css=article[data-place="olive"] .walk-text    2 h 36 min
    Element Text Should Be    css=article[data-place="market"] .walk-text    2 h 36 min
    Click Button    css=button[aria-label="Details for Market Kitchen"]
    Element Text Should Be    id=detail-walk    2 h 36 min
    Element Should Contain    id=dialog-body    straight-line distance × 1.3 at 5 km/h
    Click Button    css=#modal button[data-action="close"]
    Click Button    css=button[data-toggle="olive"]
    Click Button    css=button[data-toggle="market"]
    Click Button    id=open-compare
    Page Should Contain Element    xpath=//table[contains(@class,"comparison")]//th[@scope="row"][normalize-space()="Walking"]
    Element Should Contain    css=table.comparison    2 h 36 min

Walking Time Reads In Minutes And In Hours
    [Tags]    AC-03
    Set Filters    Stays    10    0
    Place Names Should Be    Casa Lino    Patio Azul
    Element Text Should Be    css=article[data-place="linen"] .walk-text    19 min
    Element Text Should Be    css=article[data-place="patio"] .walk-text    1 h 34 min
    Set Filters    Attractions    1    0
    Place Names Should Be    Gothic Passage
    Element Text Should Be    css=article[data-place="arcade"] .walk-text    13 min

Time Budget Lists Places Reachable In Time
    [Tags]    AC-04
    Search City    Mannheim
    Element Text Should Be    id=origin    Exploring from Water Tower
    Set Walking Budget    15
    Place Names Should Be    Neckar Table    Quadrat Kitchen    Planken Counter    Fountain Walk
    Element Text Should Be    id=result-count    4 places within 10 km and 15 min on foot
    Element Attribute Value Should Be    css=button[data-min="15"]    aria-pressed    true

Time Budget Includes The Exact Boundary
    [Tags]    AC-04
    Search City    Mannheim
    Set Filters    Restaurants    10    0
    Set Walking Budget    15
    Place Names Should Be    Neckar Table    Quadrat Kitchen    Planken Counter
    Element Text Should Be    css=article[data-place="neckar-table"] .walk-text    15 min
    Set Walking Budget    20
    Place Names Should Be    Neckar Table    Quadrat Kitchen    Ring Kitchen    Planken Counter
    Element Text Should Be    css=article[data-place="ring-kitchen"] .walk-text    16 min

Any Time And Reset Clear The Time Budget
    [Tags]    AC-04
    Search City    Mannheim
    Set Filters    Restaurants    10    0
    Set Walking Budget    10
    Place Names Should Be    Quadrat Kitchen
    Set Walking Budget    0
    Place Names Should Be    Harbour Grill    Neckar Table    Quadrat Kitchen    Ring Kitchen    Planken Counter
    Set Walking Budget    10
    Click Button    id=reset
    Element Attribute Value Should Be    css=button[data-min="0"]    aria-pressed    true
    Element Text Should Be    id=result-count    10 places within 10 km

Remove Time Limit From An Empty Result
    [Tags]    AC-04
    Search City    Mannheim
    Set Filters    Stays    10    0
    Set Walking Budget    10
    Element Text Should Be    id=result-count    0 places within 10 km and 10 min on foot
    Click Button    css=#cards button[data-action="drop-time"]
    Place Names Should Be    Garden Guesthouse    Hotel Quadrat    Campus Inn
    Element Attribute Value Should Be    css=button[data-min="0"]    aria-pressed    true

Time Budget Leaves The Barcelona Guide Unchanged
    [Tags]    AC-04    AC-01
    Set Filters    Restaurants    10    0
    Place Names Should Be    Olive Table    Market Kitchen
    Element Attribute Value Should Be    css=button[data-min="0"]    aria-pressed    true
    Set Filters    All places    10    0
    Set Walking Budget    30
    Place Names Should Be    Casa Lino    Gothic Passage    Fountain Gardens

Leave Time Lists Only Places Open On Arrival
    [Tags]    AC-07
    Search City    Mannheim
    Set Walking Budget    15
    Set Leave Time    900
    Place Names Should Be    Neckar Table    Fountain Walk
    Element Text Should Be    id=result-count    2 places within 10 km and 15 min on foot · leaving 15:00 · open on arrival
    Element Text Should Be    css=article[data-place="neckar-table"] .hours-text    Arrive 15:15 · open until 22:00
    Element Text Should Be    css=article[data-place="fountain-walk"] .hours-text    Arrive 15:03 · open all day

Unchecking Open On Arrival Shows Every Place With Its Status
    [Tags]    AC-07
    Search City    Mannheim
    Set Walking Budget    15
    Set Leave Time    900
    Click Element    id=open-only
    Place Names Should Be    Neckar Table    Quadrat Kitchen    Planken Counter    Fountain Walk
    Element Text Should Be    id=result-count    4 places within 10 km and 15 min on foot · leaving 15:00
    Element Text Should Be    css=article[data-place="quadrat-kitchen"] .hours-text    Arrive 15:08 · opens 17:30
    Element Text Should Be    css=article[data-place="planken-counter"] .hours-text    Arrive 15:12 · opens tomorrow 10:30
    Element Attribute Value Should Be    css=article[data-place="quadrat-kitchen"]    data-hours    later
    Element Attribute Value Should Be    css=article[data-place="planken-counter"]    data-hours    closed

A Place That Closes Soon Is Marked
    [Tags]    AC-07
    Search City    Mannheim
    Set Walking Budget    15
    Set Custom Leave Time    14:00
    Place Names Should Be    Neckar Table    Quadrat Kitchen    Planken Counter    Fountain Walk
    Element Text Should Be    css=article[data-place="quadrat-kitchen"] .hours-text    Arrive 14:08 · closes 14:30
    Element Attribute Value Should Be    css=article[data-place="quadrat-kitchen"]    data-hours    closing
    Element Text Should Be    css=article[data-place="planken-counter"] .hours-text    Arrive 14:12 · open until 15:00

Reset Clears The Time And Without A Time Nothing New Is Shown
    [Tags]    AC-07
    Search City    Mannheim
    Page Should Not Contain Element    css=.hours-text
    List Selection Should Be    id=leave-select    Any time
    Element Should Not Be Visible    id=open-only
    Set Leave Time    720
    Element Should Be Visible    id=open-only
    Click Button    id=reset
    List Selection Should Be    id=leave-select    Any time
    Element Should Not Be Visible    id=open-only
    Page Should Not Contain Element    css=.hours-text

Empty Result Offers To Show Closed Places
    [Tags]    AC-07
    Search City    Mannheim
    Set Filters    Restaurants    10    0
    Set Walking Budget    15
    Set Custom Leave Time    22:00
    Element Text Should Be    id=result-count    0 places within 10 km and 15 min on foot · leaving 22:00 · open on arrival
    Click Button    css=#cards button[data-action="show-closed"]
    Place Names Should Be    Neckar Table    Quadrat Kitchen    Planken Counter
    Checkbox Should Not Be Selected    id=open-only

Details And Comparison Show The Opening Hours
    [Tags]    AC-07
    Search City    Mannheim
    Set Filters    Restaurants    10    0
    Click Button    css=button[aria-label="Details for Quadrat Kitchen"]
    Element Text Should Be    id=detail-hours    11:30–14:30, 17:30–22:00
    Click Button    css=#modal button[data-action="close"]
    Click Button    css=button[data-toggle="quadrat-kitchen"]
    Click Button    css=button[data-toggle="neckar-table"]
    Click Button    id=open-compare
    Page Should Contain Element    xpath=//table[contains(@class,"comparison")]//th[@scope="row"][normalize-space()="Opening hours"]
    Element Should Contain    css=table.comparison    11:30–14:30, 17:30–22:00
    Element Should Contain    css=table.comparison    12:00–22:00

Now Uses The Clock Of The Device
    [Tags]    AC-07
    Search City    Mannheim
    Select From List By Value    id=leave-select    now
    List Selection Should Be    id=leave-select    Now
    ${text}=    Get Text    id=result-count
    Should Match Regexp    ${text}    leaving \\d{2}:\\d{2} · open on arrival
    Page Should Contain Element    css=article .hours-text

The Opening Hours Leave The Barcelona Results Unchanged
    [Tags]    AC-07    AC-01
    Set Filters    Restaurants    10    0
    Place Names Should Be    Olive Table    Market Kitchen
    Page Should Not Contain Element    css=.hours-text
    Set Leave Time    480
    Place Names Should Be    Market Kitchen
    Element Text Should Be    css=article[data-place="market"] .hours-text    Arrive 10:36 · open until 16:00

Sorting By Nearest First And By Lowest Price
    [Tags]    AC-08
    Search City    Mannheim
    Set Filters    Restaurants    10    0
    List Selection Should Be    id=sort    Best rated
    Place Names Should Be    Harbour Grill    Neckar Table    Quadrat Kitchen    Ring Kitchen    Planken Counter
    Select From List By Value    id=sort    nearest
    Place Names Should Be    Quadrat Kitchen    Planken Counter    Neckar Table    Ring Kitchen    Harbour Grill
    Select From List By Value    id=sort    price
    Place Names Should Be    Ring Kitchen    Planken Counter    Neckar Table    Quadrat Kitchen    Harbour Grill
    Select From List By Value    id=sort    reviews
    Place Names Should Be    Neckar Table    Quadrat Kitchen    Ring Kitchen    Planken Counter    Harbour Grill

A Price Limit Lists Only Places At Or Below That Level
    [Tags]    AC-08
    Search City    Mannheim
    Set Filters    Restaurants    10    0
    Element Attribute Value Should Be    css=button[data-price="any"]    aria-pressed    true
    Set Price Limit    1
    Place Names Should Be    Ring Kitchen    Planken Counter
    Element Text Should Be    id=result-count    2 places within 10 km · up to €
    Element Attribute Value Should Be    css=button[data-price="1"]    aria-pressed    true
    Set Price Limit    0
    Page Should Not Contain Element    css=#cards .place-name
    Set Price Limit    2
    Place Names Should Be    Neckar Table    Quadrat Kitchen    Ring Kitchen    Planken Counter

Sort And Price Combine With The Other Filters And Reset Clears Them
    [Tags]    AC-08
    Search City    Mannheim
    Set Filters    Restaurants    10    0
    Set Price Limit    1
    Select From List By Value    id=sort    nearest
    Place Names Should Be    Planken Counter    Ring Kitchen
    Set Walking Budget    15
    Place Names Should Be    Planken Counter
    Click Button    id=reset
    List Selection Should Be    id=sort    Best rated
    Element Attribute Value Should Be    css=button[data-price="any"]    aria-pressed    true

Empty Result Offers To Remove The Price Limit
    [Tags]    AC-08
    Search City    Mannheim
    Set Filters    Stays    10    0
    Set Price Limit    0
    Element Text Should Be    id=result-count    0 places within 10 km · free only
    Click Button    css=#cards button[data-action="drop-price"]
    Place Names Should Be    Garden Guesthouse    Hotel Quadrat    Campus Inn
    Element Attribute Value Should Be    css=button[data-price="any"]    aria-pressed    true

Sorting Is Hidden Without Places And Barcelona Is Unchanged
    [Tags]    AC-08    AC-01
    Set Filters    Restaurants    10    0
    Place Names Should Be    Olive Table    Market Kitchen
    Select From List By Value    id=sort    nearest
    Place Names Should Be    Olive Table    Market Kitchen
    Set Filters    All places    10    0
    Place Names Should Be    Gothic Passage    Casa Lino    Fountain Gardens    Mosaic Terrace    Patio Azul    Olive Table    Market Kitchen
    Set Price Limit    0
    Place Names Should Be    Gothic Passage    Fountain Gardens
    Set Filters    Restaurants    10    0
    Page Should Not Contain Element    css=#cards .place-name
    Element Should Not Be Visible    id=sort

The Radar And The Map Are Retired
    [Tags]    retired
    Page Should Not Contain Element    id=radar
    Page Should Not Contain Element    id=radar-toggle
    Page Should Not Contain Element    css=.radar-point
    Search City    Mannheim
    Sleep    1s
    Page Should Not Contain Element    id=radar-toggle
    Page Should Not Contain Element    css=script[src="maps/mannheim.js"]
    ${radar}=    Execute Javascript    return typeof window.TripRadarMaps
    Should Be Equal    ${radar}    undefined
    Place Names Should Be    Harbour Grill    River Promenade    Neckar Table    Palace Garden    Quadrat Kitchen    Garden Guesthouse    Ring Kitchen    Observatory Roof    Hotel Quadrat    Planken Counter

Comparison Marks The Best Value In Each Row
    [Tags]    AC-09
    Compare Lunch Places
    Element Attribute Value Should Be    css=td[data-row="walking"][data-place="quadrat-kitchen"]    data-best    true
    Element Attribute Value Should Be    css=td[data-row="walking"][data-place="neckar-table"]    data-best    false
    Element Attribute Value Should Be    css=td[data-row="distance"][data-place="quadrat-kitchen"]    data-best    true
    Element Attribute Value Should Be    css=td[data-row="rating"][data-place="neckar-table"]    data-best    true
    Element Attribute Value Should Be    css=td[data-row="reviews"][data-place="neckar-table"]    data-best    true
    Element Attribute Value Should Be    css=td[data-row="price"][data-place="planken-counter"]    data-best    true
    Element Attribute Value Should Be    css=td[data-row="price"][data-place="quadrat-kitchen"]    data-best    false
    Element Text Should Be    css=td[data-row="rating"][data-place="neckar-table"] .best    Best

Our Pick Names One Place With Its Reasons And A Note
    [Tags]    AC-09
    Compare Lunch Places
    Element Text Should Be    id=verdict    Our pick: Quadrat Kitchen — shortest walk (8 min)
    Element Should Contain    id=verdict-note    simple rule
    Element Should Contain    id=verdict-note    not a review

Equal Values Are Not Marked
    [Tags]    AC-09
    Search City    Mannheim
    Set Filters    Restaurants    10    0
    Click Button    css=button[data-toggle="quadrat-kitchen"]
    Click Button    css=button[data-toggle="neckar-table"]
    Click Button    id=open-compare
    Element Attribute Value Should Be    css=td[data-row="price"][data-place="quadrat-kitchen"]    data-best    false
    Element Attribute Value Should Be    css=td[data-row="price"][data-place="neckar-table"]    data-best    false
    Page Should Not Contain Element    css=td[data-row="price"] .best

The Pick Considers The Time To Leave
    [Tags]    AC-09
    Search City    Mannheim
    Set Filters    Restaurants    10    0
    Click Button    css=button[data-toggle="quadrat-kitchen"]
    Click Button    css=button[data-toggle="neckar-table"]
    Click Button    css=button[data-toggle="planken-counter"]
    Set Leave Time    900
    Click Button    id=open-compare
    Element Text Should Be    id=verdict    Our pick: Neckar Table — the only place open on arrival

One Place Alone Has No Verdict
    [Tags]    AC-09
    Search City    Mannheim
    Set Filters    Restaurants    10    0
    Click Button    css=button[data-toggle="quadrat-kitchen"]
    Click Button    id=nav-compare
    Page Should Not Contain Element    id=verdict
    Page Should Not Contain Element    css=td[data-best]

The Details Open The Place In The Maps App
    [Tags]    AC-10
    Search City    Mannheim
    Set Filters    Restaurants    10    0
    Click Button    css=button[aria-label="Details for Quadrat Kitchen"]
    ${href}=    Get Element Attribute    id=detail-maps    href
    Should Be Equal    ${href}    https://www.google.com/maps/search/?api=1&query=49.48721,8.47971
    Element Attribute Value Should Be    id=detail-maps    target    _blank
    ${rel}=    Get Element Attribute    id=detail-maps    rel
    Should Contain    ${rel}    noopener
    Element Text Should Be    id=detail-maps    Open in Google Maps
    Element Should Contain    id=maps-note    Fictional place
    Element Should Contain    id=maps-note    position only

The Position Follows The Guide
    [Tags]    AC-10
    Set Filters    Restaurants    10    0
    Click Button    css=button[aria-label="Details for Olive Table"]
    ${href}=    Get Element Attribute    id=detail-maps    href
    Should Be Equal    ${href}    https://www.google.com/maps/search/?api=1&query=41.38703,2.05015

The Comparison Has A Map Link For Every Place
    [Tags]    AC-10
    Search City    Mannheim
    Set Filters    Restaurants    10    0
    Click Button    css=button[data-toggle="quadrat-kitchen"]
    Click Button    css=button[data-toggle="neckar-table"]
    Click Button    id=open-compare
    Page Should Contain Element    xpath=//table[contains(@class,"comparison")]//th[@scope="row"][normalize-space()="Map"]
    ${first}=    Get Element Attribute    css=a[data-maps="quadrat-kitchen"]    href
    ${second}=    Get Element Attribute    css=a[data-maps="neckar-table"]    href
    Should Be Equal    ${first}    https://www.google.com/maps/search/?api=1&query=49.48721,8.47971
    Should Be Equal    ${second}    https://www.google.com/maps/search/?api=1&query=49.49052,8.48353
    Element Should Contain    id=maps-note    Fictional places

Saving A Place Marks It And Counts It
    [Tags]    AC-11
    Search City    Mannheim
    Element Text Should Be    id=saved-count    0
    Element Attribute Value Should Be    css=button[data-save="quadrat-kitchen"]    aria-pressed    false
    Click Button    css=button[data-save="quadrat-kitchen"]
    Element Attribute Value Should Be    css=button[data-save="quadrat-kitchen"]    aria-pressed    true
    Element Attribute Value Should Be    css=button[data-save="quadrat-kitchen"]    aria-label    Save Quadrat Kitchen
    Element Text Should Be    id=saved-count    1

Removing A Place Can Be Undone
    [Tags]    AC-11
    Search City    Mannheim
    Click Button    css=button[data-save="quadrat-kitchen"]
    Click Button    css=button[data-save="quadrat-kitchen"]
    Element Attribute Value Should Be    css=button[data-save="quadrat-kitchen"]    aria-pressed    false
    Element Should Be Visible    id=toast
    Element Should Contain    id=toast-text    Removed Quadrat Kitchen from your shortlist.
    Click Button    id=toast-undo
    Element Attribute Value Should Be    css=button[data-save="quadrat-kitchen"]    aria-pressed    true
    Element Text Should Be    id=saved-count    1
    Element Should Not Be Visible    id=toast

The Shortlist Lists The Saved Places And Leads Back From The Details
    [Tags]    AC-11
    Search City    Mannheim
    Click Button    css=button[data-save="quadrat-kitchen"]
    Click Button    css=button[data-save="neckar-table"]
    Click Button    id=nav-saved
    Element Text Should Be    id=dialog-title    Your shortlist
    ${names}=    Get WebElements    css=li[data-saved-item] .saved-name
    ${count}=    Get Length    ${names}
    Should Be Equal As Integers    ${count}    2
    Element Should Contain    css=li[data-saved-item="quadrat-kitchen"]    8 min
    Element Should Contain    css=li[data-saved-item="neckar-table"]    15 min
    Click Button    css=li[data-saved-item="neckar-table"] button[data-detail]
    Element Text Should Be    id=dialog-title    Neckar Table
    Click Button    css=#modal button[data-action="saved"]
    Element Text Should Be    id=dialog-title    Your shortlist

Saved Places Survive A Reload And Belong To Their Guide
    [Tags]    AC-11
    Search City    Mannheim
    Click Button    css=button[data-save="quadrat-kitchen"]
    Reload Page
    Search City    Mannheim
    Element Attribute Value Should Be    css=button[data-save="quadrat-kitchen"]    aria-pressed    true
    Element Text Should Be    id=saved-count    1
    Search City    Barcelona
    Element Text Should Be    id=saved-count    0

The Shortlist Holds Seven Places
    [Tags]    AC-11
    Search City    Mannheim
    FOR    ${id}    IN    harbour-grill    river-promenade    neckar-table    palace-garden    quadrat-kitchen    garden-guesthouse    ring-kitchen
        Click Button    css=button[data-save="${id}"]
    END
    Element Text Should Be    id=saved-count    7
    Click Button    css=button[data-save="observatory-roof"]
    Element Attribute Value Should Be    css=button[data-save="observatory-roof"]    aria-pressed    false
    Element Text Should Be    id=saved-count    7
    Element Should Contain    id=toast-text    Your shortlist is full (7 places). Remove one to save another.
    Element Should Not Be Visible    id=toast-undo

Saved Places Can Be Compared From The Shortlist
    [Tags]    AC-11
    Search City    Mannheim
    Click Button    css=button[data-save="quadrat-kitchen"]
    Click Button    css=button[data-save="neckar-table"]
    Click Button    id=nav-saved
    Click Button    css=#modal button[data-action="compare-saved"]
    Element Text Should Be    id=dialog-title    Compare places
    Element Text Should Be    id=verdict    Our pick: Neckar Table — best rated (4.8)

The Shortlist Dialog Handles Empty And Removed Lists
    [Tags]    AC-11
    Search City    Mannheim
    Click Button    id=nav-saved
    Element Should Contain    id=dialog-body    Nothing saved yet
    Page Should Not Contain Element    css=button[data-action="compare-saved"]
    Click Button    css=#modal button[data-action="close"]
    Click Button    css=button[data-save="quadrat-kitchen"]
    Click Button    id=nav-saved
    Click Button    css=button[data-unsave="quadrat-kitchen"]
    Element Should Contain    id=dialog-body    Nothing saved yet
    Element Should Contain    id=toast-text    Removed Quadrat Kitchen from your shortlist.
    Click Button    id=toast-undo
    Element Should Contain    css=li[data-saved-item="quadrat-kitchen"]    Quadrat Kitchen

Details Can Save A Place Too
    [Tags]    AC-11
    Search City    Mannheim
    Click Button    css=button[aria-label="Details for Quadrat Kitchen"]
    Element Attribute Value Should Be    css=#modal button[data-save="quadrat-kitchen"]    aria-pressed    false
    Click Button    css=#modal button[data-save="quadrat-kitchen"]
    Element Attribute Value Should Be    css=#modal button[data-save="quadrat-kitchen"]    aria-pressed    true
    Element Text Should Be    id=saved-count    1

Only The Essential Filters Are Shown At First
    [Tags]    AC-12
    Element Should Be Visible    id=group-category
    Element Should Be Visible    id=group-time
    Element Should Be Visible    id=group-leave
    Element Should Not Be Visible    id=more-filters-body
    Element Should Not Be Visible    id=group-radius
    Element Should Not Be Visible    id=group-rating
    Element Should Not Be Visible    id=group-price
    Element Attribute Value Should Be    id=more-filters-toggle    aria-expanded    false
    Element Should Not Be Visible    id=more-filters-count
    ${visible}=    Execute Javascript    return [...document.querySelectorAll('.filters fieldset')].filter(group => group.offsetParent !== null).length
    Should Be Equal As Integers    ${visible}    3

More Filters Open On Request And Count The Hidden Active Filters
    [Tags]    AC-12
    Click Button    id=more-filters-toggle
    Element Attribute Value Should Be    id=more-filters-toggle    aria-expanded    true
    Element Should Be Visible    id=group-radius
    Element Should Be Visible    id=group-rating
    Element Should Be Visible    id=group-price
    Select From List By Value    id=rating    4.5
    Click Button    css=button[data-price="1"]
    Element Text Should Be    id=more-filters-count    2
    Click Button    id=more-filters-toggle
    Element Should Not Be Visible    id=more-filters-body
    Element Text Should Be    id=more-filters-count    2
    Click Button    id=more-filters-toggle
    Click Button    css=button[data-km="5"]
    Element Text Should Be    id=more-filters-count    3

Every Visible Group Offers At Most Seven Choices
    [Tags]    AC-12
    ${category}=    Get Element Count    css=#categories input
    ${time}=    Get Element Count    css=#time-presets button
    ${leave}=    Get Element Count    css=#leave-select option
    Should Be Equal As Integers    ${category}    4
    Should Be Equal As Integers    ${time}    6
    Should Be Equal As Integers    ${leave}    7

Time Details Appear Only When They Apply
    [Tags]    AC-12
    Element Should Not Be Visible    id=leave-time
    Element Should Not Be Visible    id=open-only
    Select From List By Value    id=leave-select    custom
    Element Should Be Visible    id=leave-time
    Element Should Not Be Visible    id=open-only
    Select From List By Value    id=leave-select    720
    Element Should Not Be Visible    id=leave-time
    Element Should Be Visible    id=open-only
    Select From List By Value    id=leave-select    any
    Element Should Not Be Visible    id=open-only

Chips Show The Active Filters And Remove Them One By One
    [Tags]    AC-12
    Search City    Mannheim
    Element Should Not Be Visible    id=active-filters
    Set Filters    Restaurants    5    4.5
    Set Walking Budget    15
    Set Leave Time    900
    Set Price Limit    1
    ${texts}=    Chip Texts
    ${expected}=    Create List    Restaurants    Within 5 km    4.5+ stars    Up to 15 min    Leaving 15:00    Up to €
    Lists Should Be Equal    ${texts}    ${expected}
    Click Button    css=#active-filters button[data-clear="price"]
    Element Attribute Value Should Be    css=button[data-price="any"]    aria-pressed    true
    Click Button    css=#active-filters button[data-clear="leave"]
    List Selection Should Be    id=leave-select    Any time
    Click Button    css=#active-filters button[data-clear="radius"]
    Element Text Should Be    id=radius-value    10 km
    Click Button    css=#active-filters button[data-clear="category"]
    Radio Button Should Be Set To    category    All places
    Click Button    css=#active-filters button[data-clear="rating"]
    List Selection Should Be    id=rating    Any rating
    ${texts}=    Chip Texts
    ${left}=    Create List    Up to 15 min
    Lists Should Be Equal    ${texts}    ${left}
    Click Button    css=#active-filters button[data-clear="minutes"]
    Element Should Not Be Visible    id=active-filters

The Button For Hidden Filters Names Its Action In Both States
    [Tags]    AC-13
    Element Text Should Be    css=#more-filters-toggle .toggle-text    More filters
    Element Attribute Value Should Be    id=more-filters-toggle    aria-expanded    false
    Click Button    id=more-filters-toggle
    Element Text Should Be    css=#more-filters-toggle .toggle-text    Fewer filters
    Element Attribute Value Should Be    id=more-filters-toggle    aria-expanded    true
    Click Button    css=button[data-price="1"]
    Element Text Should Be    id=more-filters-count    1
    Element Text Should Be    css=#more-filters-toggle .toggle-text    Fewer filters
    Click Button    id=more-filters-toggle
    Element Text Should Be    css=#more-filters-toggle .toggle-text    More filters
    Element Text Should Be    id=more-filters-count    1

Every Control In The Filter Bar Looks The Same
    [Tags]    AC-13
    Show More Filters
    ${m}=    Execute Javascript    return (function () {
    ...    const bar = document.querySelector('.filters');
    ...    const shown = element => element.offsetParent !== null;
    ...    const controls = [...bar.querySelectorAll('select, .choice-grid button, .more-toggle, label.category')].filter(shown);
    ...    const rounded = [...bar.querySelectorAll('select, .choice-grid button, .more-toggle')].filter(shown);
    ...    const look = element => { const style = getComputedStyle(element); return [style.backgroundColor, style.color, style.fontWeight].join('|'); };
    ...    const grid = id => { const buttons = [...document.getElementById(id).querySelectorAll('button')]; const widths = buttons.map(button => Math.round(button.getBoundingClientRect().width)); const lefts = new Set(buttons.map(button => Math.round(button.getBoundingClientRect().left))); return {columns: lefts.size, spread: Math.max(...widths) - Math.min(...widths)}; };
    ...    return {
    ...      minHeight: Math.min(...controls.map(element => Math.round(element.getBoundingClientRect().height))),
    ...      radii: [...new Set(rounded.map(element => getComputedStyle(element).borderTopLeftRadius))],
    ...      time: grid('time-presets'), distance: grid('presets'), price: grid('price-presets'),
    ...      lookCategory: look(bar.querySelector('.category:has(input:checked)')),
    ...      lookTime: look(bar.querySelector('#time-presets [aria-pressed="true"]')),
    ...      lookDistance: look(bar.querySelector('#presets [aria-pressed="true"]')),
    ...      lookPrice: look(bar.querySelector('#price-presets [aria-pressed="true"]'))
    ...    };
    ...    })()
    Should Be True    ${m}[minHeight] >= 40
    Length Should Be    ${m}[radii]    1
    Should Be Equal As Integers    ${m}[time][columns]    3
    Should Be Equal As Integers    ${m}[distance][columns]    4
    Should Be Equal As Integers    ${m}[price][columns]    2
    Should Be True    ${m}[time][spread] <= 1
    Should Be True    ${m}[distance][spread] <= 1
    Should Be True    ${m}[price][spread] <= 1
    Should Be Equal    ${m}[lookTime]    ${m}[lookCategory]
    Should Be Equal    ${m}[lookDistance]    ${m}[lookCategory]
    Should Be Equal    ${m}[lookPrice]    ${m}[lookCategory]

Clear All Waits For A Filter And The Layout Stays Still
    [Tags]    AC-13
    Search City    Mannheim
    Element Text Should Be    id=reset    Clear all
    Element Should Be Disabled    id=reset
    Element Should Be Visible    id=no-filters
    Element Text Should Be    id=no-filters    No filters applied
    ${before}=    Execute Javascript    return Math.round(document.getElementById('cards').getBoundingClientRect().top)
    Set Walking Budget    45
    ${after}=    Execute Javascript    return Math.round(document.getElementById('cards').getBoundingClientRect().top)
    Should Be Equal As Integers    ${before}    ${after}
    Element Should Be Enabled    id=reset
    Element Should Not Be Visible    id=no-filters
    Click Button    id=reset
    Element Should Be Disabled    id=reset
    Element Should Be Visible    id=no-filters
    Select From List By Value    id=sort    nearest
    Element Should Be Enabled    id=reset
    Click Button    id=reset
    List Selection Should Be    id=sort    Best rated
    Element Should Be Disabled    id=reset

More Filters Stays Open While The Filters Change
    [Tags]    AC-13
    Click Button    id=more-filters-toggle
    Select From List By Value    id=rating    4.5
    Click Button    css=button[data-price="1"]
    Click Button    css=button[data-km="5"]
    Element Should Be Visible    id=group-price
    Element Should Be Visible    id=group-radius
    Element Attribute Value Should Be    id=more-filters-toggle    aria-expanded    true
    Click Button    id=reset
    Element Should Be Visible    id=group-price
    Element Attribute Value Should Be    id=more-filters-toggle    aria-expanded    true

A Skip Link Leads To The Results
    [Tags]    AC-13
    Press Keys    None    TAB
    ${first}=    Execute Javascript    return document.activeElement.className
    Should Contain    ${first}    skip-link
    Press Keys    None    ENTER
    ${id}=    Execute Javascript    return document.activeElement.id
    Should Be Equal    ${id}    results-heading

The Page Has Clear Landmarks And One Top Level Heading
    [Tags]    AC-13
    ${m}=    Execute Javascript    return {
    ...    mains: document.querySelectorAll('main').length,
    ...    asidesInMain: document.querySelectorAll('main aside').length,
    ...    headings: [...document.querySelectorAll('h1')].filter(element => element.offsetParent !== null).length,
    ...    language: document.documentElement.lang,
    ...    region: document.querySelectorAll('main section[aria-label="Place filters"]').length
    ...    }
    Should Be Equal As Integers    ${m}[mains]    1
    Should Be Equal As Integers    ${m}[asidesInMain]    0
    Should Be Equal As Integers    ${m}[headings]    1
    Should Be Equal    ${m}[language]    en
    Should Be Equal As Integers    ${m}[region]    1

Interactive Elements Are Big Enough To Hit
    [Tags]    AC-13
    Search City    Mannheim
    Show More Filters
    Set Leave Time    720
    Set Price Limit    1
    ${small}=    Execute Javascript    return (function () {
    ...    const selector = '.filters button, .filters select, .filters input:not([type=radio]):not([type=checkbox]):not([type=range]), .filters label.category, .filters label.check, .chips button, .card-foot button, .card .save, nav button, nav a, .results-tools select, #city-form button';
    ...    const found = [];
    ...    for (const element of document.querySelectorAll(selector)) {
    ...      if (element.offsetParent === null) continue;
    ...      const box = element.getBoundingClientRect();
    ...      const needed = element.classList.contains('save') ? 44 : 36;
    ...      if (box.height < needed || box.width < 24) found.push((element.id || element.className || element.tagName) + ' ' + Math.round(box.width) + 'x' + Math.round(box.height));
    ...    }
    ...    return found;
    ...    })()
    Should Be Empty    ${small}    Too small: ${small}

A Dialog Returns The Focus To The Element That Opened It
    [Tags]    AC-13
    Search City    Mannheim
    Click Button    css=button[aria-label="Details for Harbour Grill"]
    Press Keys    None    ESCAPE
    ${label}=    Execute Javascript    return document.activeElement.getAttribute('aria-label')
    Should Be Equal    ${label}    Details for Harbour Grill

Saving A Place Is Announced To Screen Readers
    [Tags]    AC-13
    Search City    Mannheim
    Click Button    css=button[data-save="quadrat-kitchen"]
    Element Text Should Be    id=announce    Quadrat Kitchen saved to your shortlist
    Element Attribute Value Should Be    id=announce    role    status

The Automated Accessibility Audit Passes On The Start Views
    [Tags]    AC-13    audit
    Run Axe Audit
    Search City    Mannheim
    Run Axe Audit

The Automated Accessibility Audit Passes With Filters And Chips
    [Tags]    AC-13    audit
    Search City    Mannheim
    Set Filters    Restaurants    5    4.5
    Set Walking Budget    15
    Set Leave Time    900
    Set Price Limit    1
    Run Axe Audit

The Automated Accessibility Audit Passes In The Empty Result And In The Dialogs
    [Tags]    AC-13    audit
    Search City    Mannheim
    Set Filters    Stays    10    0
    Set Price Limit    0
    Element Text Should Be    id=result-count    0 places within 10 km · free only
    Run Axe Audit
    Click Button    id=reset
    Click Button    css=button[data-save="quadrat-kitchen"]
    Click Button    css=button[aria-label="Details for Harbour Grill"]
    Run Axe Audit
    Click Button    css=#modal button[data-action="close"]
    Click Button    id=nav-saved
    Run Axe Audit
    Click Button    css=#modal button[data-action="close"]
    Click Button    css=button[data-toggle="quadrat-kitchen"]
    Click Button    css=button[data-toggle="neckar-table"]
    Click Button    id=open-compare
    Run Axe Audit

The Automated Accessibility Audit Passes On A Narrow Screen
    [Tags]    AC-13    audit
    [Teardown]    Set Window Size    1366    900
    Set Window Size    500    900
    Search City    Mannheim
    Show More Filters
    Set Price Limit    1
    Run Axe Audit

A City From The Database Opens A Generated Guide
    [Tags]    AC-14
    Search City    Paris
    Element Text Should Be    id=destination    Paris
    Element Text Should Be    id=origin    Exploring from City centre
    ${region}=    Execute Javascript    return document.getElementById('region').textContent
    Should Be Equal    ${region}    France
    Element Text Should Be    id=sample-note    Generated sample places
    ${image}=    Execute Javascript    return document.querySelector('.hero').style.getPropertyValue('--city-image')
    Should Contain    ${image}    linear-gradient
    ${cards}=    Get Element Count    css=#cards .card
    Should Be Equal As Integers    ${cards}    10
    Set Filters    Restaurants    10    0
    ${cards}=    Get Element Count    css=#cards .card
    Should Be Equal As Integers    ${cards}    5
    Element Should Contain    css=footer    GeoNames

A Hand Made Guide Keeps Its Photo And Needs No Note
    [Tags]    AC-14
    Element Should Not Be Visible    id=sample-note
    ${image}=    Execute Javascript    return document.querySelector('.hero').style.getPropertyValue('--city-image')
    Should Contain    ${image}    url(
    Search City    Mannheim
    Element Should Not Be Visible    id=sample-note

Other Names And Spellings Find The Same City
    [Tags]    AC-14
    ${pairs}=    Create List    Cologne|Köln    Munchen|Munich    Wien|Vienna    Prag|Prague    Paris, France|Paris    koln|Köln
    FOR    ${pair}    IN    @{pairs}
        ${input}    ${expected}=    Split String    ${pair}    |
        Search City    ${input}
        Element Text Should Be    id=destination    ${expected}
    END
    Search City    Paris, Germany
    Element Text Should Be    id=result-count    No matching destination

The Same City Gets The Same Places Every Time
    [Tags]    AC-14
    Search City    Berlin
    ${first}=    Execute Javascript    return [...document.querySelectorAll('#cards .place-name')].map(name => name.textContent).join('|')
    Reload Page
    Search City    Berlin
    ${second}=    Execute Javascript    return [...document.querySelectorAll('#cards .place-name')].map(name => name.textContent).join('|')
    Should Be Equal    ${first}    ${second}
    Search City    Tokyo
    ${other}=    Execute Javascript    return [...document.querySelectorAll('#cards .place-name')].map(name => name.textContent).join('|')
    Should Not Be Equal    ${first}    ${other}

The Other Functions Work In A Generated Guide
    [Tags]    AC-14
    Search City    Berlin
    Set Leave Time    720
    ${lines}=    Get Element Count    css=#cards .hours-text
    ${cards}=    Get Element Count    css=#cards .card
    Should Be Equal As Integers    ${lines}    ${cards}
    Select From List By Value    id=leave-select    any
    Click Button    css=#cards button[data-save]
    Element Text Should Be    id=saved-count    1
    Reload Page
    Search City    Berlin
    Element Text Should Be    id=saved-count    1
    Click Button    css=#cards .card-photo
    ${href}=    Get Element Attribute    id=detail-maps    href
    Should Match Regexp    ${href}    query=52\\.\\d+,13\\.\\d+
    Click Button    css=#modal button[data-action="close"]
    Click Button    css=#cards [data-toggle]
    Click Button    css=#cards .card:nth-child(2) [data-toggle]
    Click Button    id=open-compare
    Element Should Be Visible    id=verdict

The Search Bar Offers Suggestions Of Its Own
    [Tags]    AC-15
    Page Should Not Contain Element    id=city-options
    Element Should Not Be Visible    id=city-list
    Click Element    id=city
    Element Should Be Visible    id=city-list
    ${count}=    Get Element Count    css=#city-list [role="option"]
    Should Be Equal As Integers    ${count}    8
    ${first}=    Execute Javascript    return [...document.querySelectorAll('#city-list .sg-name')].slice(0, 4).map(name => name.textContent).join('|')
    Should Be Equal    ${first}    Barcelona|Lisbon|Madrid|Mannheim
    Element Should Contain    css=#city-list [role="option"]:nth-child(1)    Spain
    Element Should Contain    css=#city-list [role="option"]:nth-child(1)    Curated
    Input Text    id=city    Ber
    Element Should Contain    css=#city-list [role="option"]:nth-child(1)    Berlin
    Element Should Contain    css=#city-list [role="option"]:nth-child(1)    Germany
    Element Text Should Be    css=#city-list [role="option"]:nth-child(1) mark    Ber
    Input Text    id=city    zzzzzz
    Element Should Contain    id=city-list    No city found. Try another spelling.
    ${options}=    Get Element Count    css=#city-list [role="option"][aria-disabled="true"]
    Should Be Equal As Integers    ${options}    1

A Suggestion Opens Its City With The Mouse
    [Tags]    AC-15
    Input Text    id=city    Ham
    Click Element    css=#city-list [role="option"]:nth-child(1)
    Element Text Should Be    id=destination    Hamburg
    Element Should Not Be Visible    id=city-list
    ${value}=    Get Value    id=city
    Should Be Equal    ${value}    Hamburg

The Suggestions Work With The Keyboard
    [Tags]    AC-15
    Input Text    id=city    Mun
    Press Keys    id=city    ARROW_DOWN
    ${active}=    Execute Javascript    return document.getElementById('city').getAttribute('aria-activedescendant')
    Should Not Be Empty    ${active}
    Element Attribute Value Should Be    id=${active}    aria-selected    true
    Press Keys    id=city    ARROW_DOWN
    Press Keys    id=city    ARROW_UP
    Press Keys    id=city    ENTER
    Element Text Should Be    id=destination    Munich
    Element Should Not Be Visible    id=city-list
    Input Text    id=city    Par
    Press Keys    id=city    ESCAPE
    Element Should Not Be Visible    id=city-list
    ${value}=    Get Value    id=city
    Should Be Equal    ${value}    Par
    Press Keys    id=city    ARROW_DOWN
    Element Should Be Visible    id=city-list
    Press Keys    id=city    TAB
    Element Should Not Be Visible    id=city-list

Enter Without A Chosen Suggestion Searches The Typed Text
    [Tags]    AC-15
    Input Text    id=city    Cologne
    Press Keys    id=city    ENTER
    Element Text Should Be    id=destination    Köln
    Input Text    id=city    Atlantis
    Press Keys    id=city    ENTER
    Element Text Should Be    id=result-count    No matching destination

The Search Bar Follows The Combobox Pattern
    [Tags]    AC-15
    Element Attribute Value Should Be    id=city    role    combobox
    Element Attribute Value Should Be    id=city    aria-controls    city-list
    Element Attribute Value Should Be    id=city    aria-autocomplete    list
    Element Attribute Value Should Be    id=city    aria-expanded    false
    Element Attribute Value Should Be    id=city-list    role    listbox
    Click Element    id=city
    Element Attribute Value Should Be    id=city    aria-expanded    true
    Input Text    id=city    Ber
    ${live}=    Get Text    id=announce
    Should Contain    ${live}    suggestions
    ${height}=    Execute Javascript    return Math.round(document.querySelector('#city-list [role="option"]').getBoundingClientRect().height)
    Should Be True    ${height} >= 44

The Focus Is Shown Around The Whole Search Bar
    [Tags]    AC-15
    Click Element    id=city
    ${shadow}=    Execute Javascript    return getComputedStyle(document.getElementById('city-form')).boxShadow
    Should Not Be Equal    ${shadow}    none
    ${outline}=    Execute Javascript    return getComputedStyle(document.getElementById('city')).outlineStyle
    Should Be Equal    ${outline}    none

The Suggestion List Stays Inside A Narrow Window
    [Tags]    AC-15
    [Teardown]    Set Window Size    1366    900
    Set Window Size    500    900
    Click Element    id=city
    ${inside}=    Execute Javascript    const box = document.getElementById('city-list').getBoundingClientRect(); return box.left >= 0 && box.right <= window.innerWidth
    Should Be True    ${inside}

The Automated Accessibility Audit Passes With The Suggestion List Open
    [Tags]    AC-15    audit
    Click Element    id=city
    Input Text    id=city    San
    Element Should Be Visible    id=city-list
    Run Axe Audit

All Selection Lists Look The Same And Not Like The System
    [Tags]    AC-16
    Show More Filters
    ${m}=    Execute Javascript    return (function () {
    ...    const look = element => { const style = getComputedStyle(element); return {appearance: style.appearance, image: style.backgroundImage, padding: parseFloat(style.paddingRight), height: element.getBoundingClientRect().height, radius: style.borderTopLeftRadius, border: style.borderTopColor, font: style.fontSize}; };
    ...    const field = getComputedStyle(document.querySelector('.sort-field'));
    ...    return {leave: look(document.getElementById('leave-select')), rating: look(document.getElementById('rating')), sort: look(document.getElementById('sort')),
    ...      fieldRadius: field.borderTopLeftRadius, fieldBorder: field.borderTopColor, fieldHeight: document.querySelector('.sort-field').getBoundingClientRect().height};
    ...    })()
    FOR    ${name}    IN    leave    rating    sort
        Should Be Equal    ${m}[${name}][appearance]    none
        Should Contain    ${m}[${name}][image]    svg
        Should Be True    ${m}[${name}][padding] >= 32
        Should Be True    ${m}[${name}][height] >= 38
    END
    Should Be Equal    ${m}[leave][radius]    ${m}[rating][radius]
    Should Be Equal    ${m}[leave][radius]    ${m}[fieldRadius]
    Should Be Equal    ${m}[leave][border]    ${m}[rating][border]
    Should Be Equal    ${m}[leave][border]    ${m}[fieldBorder]
    Should Be Equal    ${m}[leave][font]    ${m}[rating][font]
    Should Be Equal    ${m}[leave][font]    ${m}[sort][font]
    Should Be True    ${m}[leave][height] >= 40
    Should Be True    ${m}[rating][height] >= 40
    Should Be True    ${m}[fieldHeight] >= 40

The Sort Field Has A Visible Label
    [Tags]    AC-16
    Element Should Be Visible    css=.sort-field .sort-label
    Element Text Should Be    css=.sort-field .sort-label    Sort by
    ${name}=    Execute Javascript    return document.getElementById('sort').labels[0].textContent
    Should Contain    ${name}    Sort by

A Selection List Shows A Focus Ring
    [Tags]    AC-16
    Show More Filters
    Execute Javascript    document.getElementById('rating').focus()
    ${ring}=    Execute Javascript    const style = getComputedStyle(document.getElementById('rating')); return style.outlineStyle + ' ' + parseFloat(style.outlineWidth)
    Should Be Equal    ${ring}    solid 3

The Sort Field Does Not Widen A Narrow Page
    [Tags]    AC-16
    [Teardown]    Set Window Size    1366    900
    Set Window Size    500    900
    ${over}=    Execute Javascript    return document.documentElement.scrollWidth - window.innerWidth
    Should Be True    ${over} <= 0

*** Keywords ***
Search City
    [Arguments]    ${query}
    Input Text    id=city    ${query}
    Click Button    css=#city-form button

Place Names Should Be
    [Arguments]    @{names}
    ${actual}=    Visible Place Names
    Lists Should Be Equal    ${actual}    ${names}

Open TripRadar
    IF    not $APP_URL
        ${file}=    Normalize Path    ${CURDIR}/../index.html
        ${url}=    Evaluate    pathlib.Path($file).as_uri()    modules=pathlib
        Set Suite Variable    ${APP_URL}    ${url}
    END
    Open Browser    ${APP_URL}    ${BROWSER}
    Set Window Size    1366    900

Set Filters
    [Arguments]    ${category}    ${radius}    ${rating}
    Show More Filters
    Click Element    xpath=//label[input[@name="category" and @value="${category}"]]
    IF    int($radius) == 1
        Press Keys    id=radius    HOME
    ELSE
        Click Button    css=button[data-km="${radius}"]
    END
    ${rating_value}=    Convert To String    ${rating}
    Select From List By Value    id=rating    ${rating_value}

Visible Place Names
    ${headings}=    Get WebElements    css=#cards .place-name
    ${names}=    Create List
    FOR    ${heading}    IN    @{headings}
        ${name}=    Get Text    ${heading}
        Append To List    ${names}    ${name}
    END
    RETURN    ${names}

Set Walking Budget
    [Arguments]    ${minutes}
    Click Button    css=button[data-min="${minutes}"]

Set Leave Time
    [Arguments]    ${minutes}
    Select From List By Value    id=leave-select    ${minutes}

Set Custom Leave Time
    [Arguments]    ${clock}
    Select From List By Value    id=leave-select    custom
    Execute Javascript    const input = document.getElementById('leave-time'); input.value = '${clock}'; input.dispatchEvent(new Event('change', {bubbles: true}));

Show More Filters
    ${expanded}=    Get Element Attribute    id=more-filters-toggle    aria-expanded
    IF    '${expanded}' != 'true'
        Click Button    id=more-filters-toggle
    END

Set Price Limit
    [Arguments]    ${level}
    Show More Filters
    Click Button    css=button[data-price="${level}"]

Compare Lunch Places
    Search City    Mannheim
    Set Filters    Restaurants    10    0
    Click Button    css=button[data-toggle="quadrat-kitchen"]
    Click Button    css=button[data-toggle="neckar-table"]
    Click Button    css=button[data-toggle="planken-counter"]
    Click Button    id=open-compare

Fresh Page
    Go To    ${APP_URL}
    Execute Javascript    window.localStorage.clear()
    Reload Page

Chip Texts
    ${chips}=    Get WebElements    css=#active-filters .chip
    ${texts}=    Create List
    FOR    ${chip}    IN    @{chips}
        ${text}=    Get Text    ${chip}
        Append To List    ${texts}    ${text}
    END
    RETURN    ${texts}

Run Axe Audit
    ${folder}=    Evaluate    os.path.dirname(axe_selenium_python.__file__)    modules=os,axe_selenium_python
    ${axe}=    Get File    ${folder}/node_modules/axe-core/axe.min.js    encoding=UTF-8
    Execute Javascript    ${axe}
    ${found}=    Execute Async Javascript    const done = arguments[arguments.length - 1]; axe.run(document, {runOnly: {type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']}}).then(result => done(result.violations.map(violation => violation.id + ' (' + violation.nodes.length + '): ' + violation.nodes[0].target.join(' '))));
    Should Be Empty    ${found}    axe-core found violations: ${found}
