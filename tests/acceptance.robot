*** Settings ***
Documentation       Browser acceptance checks for the offline city guides.
Library             SeleniumLibrary
Library             Collections
Library             OperatingSystem
Suite Setup         Open TripRadar
Suite Teardown      Close All Browsers
Test Setup          Go To    ${APP_URL}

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
    Page Should Contain Element    css=#city-options option[value="Lisbon"]
    Search City    Rome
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
    Search City    Rome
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

Radar Shows One Marker Per Listed Place And Rings In Minutes
    [Tags]    AC-05
    Search City    Mannheim
    Open Radar
    Wait For Radar Map
    Set Walking Budget    15
    Place Names Should Be    Neckar Table    Quadrat Kitchen    Planken Counter    Fountain Walk
    Element Should Be Visible    id=radar-svg
    ${markers}=    Get Element Count    css=#radar-svg .radar-point
    Should Be Equal As Integers    ${markers}    4
    FOR    ${id}    IN    neckar-table    quadrat-kitchen    planken-counter    fountain-walk
        Page Should Contain Element    css=#radar-svg .radar-point[data-radar="${id}"]
    END
    Page Should Not Contain Element    css=#radar-svg .radar-point[data-radar="ring-kitchen"]
    ${rings}=    Get Element Count    css=#radar-svg .radar-ring-label
    Should Be Equal As Integers    ${rings}    3
    Element Text Should Be    css=#radar-svg .radar-ring-label[data-minutes="5"]    5 min
    Element Text Should Be    css=#radar-svg .radar-ring-label[data-minutes="15"]    15 min

Radar Follows The Filters
    [Tags]    AC-05
    Search City    Mannheim
    Open Radar
    Wait For Radar Map
    Set Filters    Restaurants    10    0
    ${markers}=    Get Element Count    css=#radar-svg .radar-point
    Should Be Equal As Integers    ${markers}    5
    Set Walking Budget    10
    ${markers}=    Get Element Count    css=#radar-svg .radar-point
    Should Be Equal As Integers    ${markers}    1
    Set Walking Budget    0
    Set Filters    Restaurants    10    4.7
    ${markers}=    Get Element Count    css=#radar-svg .radar-point
    Should Be Equal As Integers    ${markers}    3

Radar Markers Use Different Shapes For Each Category
    [Tags]    AC-05
    Search City    Mannheim
    Open Radar
    Wait For Radar Map
    Set Walking Budget    30
    Page Should Contain Element    css=#radar-svg .radar-point[data-radar="quadrat-kitchen"].shape-circle
    Page Should Contain Element    css=#radar-svg .radar-point[data-radar="fountain-walk"].shape-diamond
    Page Should Contain Element    css=#radar-svg .radar-point[data-radar="hotel-quadrat"].shape-square

Selecting A Marker Shows The Place And Marks Its Card
    [Tags]    AC-05
    Search City    Mannheim
    Open Radar
    Wait For Radar Map
    Click Element    css=#radar-svg .radar-point[data-radar="quadrat-kitchen"]
    Element Should Contain    id=radar-readout    Quadrat Kitchen
    Element Should Contain    id=radar-readout    8 min
    Element Should Contain    id=radar-readout    500 m
    Element Attribute Value Should Be    css=article[data-place="quadrat-kitchen"]    data-linked    true
    Click Button    css=#radar-readout button[data-detail="quadrat-kitchen"]
    Element Text Should Be    id=dialog-title    Quadrat Kitchen

Radar Is Hidden Until The Traveller Opens It
    [Tags]    AC-05
    Element Should Not Be Visible    id=radar
    Element Should Be Visible    id=radar-toggle
    Element Text Should Be    css=#radar-toggle .radar-toggle-text    Show radar
    Element Attribute Value Should Be    id=radar-toggle    aria-expanded    false
    Click Button    id=radar-toggle
    Element Should Be Visible    id=radar
    Element Text Should Be    css=#radar-toggle .radar-toggle-text    Hide radar
    Element Attribute Value Should Be    id=radar-toggle    aria-expanded    true
    ${markers}=    Get Element Count    css=#radar-svg .radar-point
    Should Be Equal As Integers    ${markers}    7
    Page Should Contain Element    css=#cards .place-name
    Click Button    id=radar-toggle
    Element Should Not Be Visible    id=radar
    Element Attribute Value Should Be    id=radar-toggle    aria-expanded    false
    Click Button    id=radar-toggle
    Click Button    id=radar-close
    Element Should Not Be Visible    id=radar
    Element Attribute Value Should Be    id=radar-toggle    aria-expanded    false

Hiding The Radar Removes The Outline Of The Linked Card
    [Tags]    AC-05
    Search City    Mannheim
    Open Radar
    Wait For Radar Map
    Click Element    css=#radar-svg .radar-point[data-radar="quadrat-kitchen"]
    Element Attribute Value Should Be    css=article[data-place="quadrat-kitchen"]    data-linked    true
    Click Button    id=radar-toggle
    Element Attribute Value Should Be    css=article[data-place="quadrat-kitchen"]    data-linked    false

An Open Radar Stays Open When Filters Or The Guide Change
    [Tags]    AC-05
    Search City    Mannheim
    Open Radar
    Wait For Radar Map
    Set Filters    Restaurants    10    0
    Element Should Be Visible    id=radar
    Search City    Barcelona
    Element Should Be Visible    id=radar
    Element Attribute Value Should Be    id=radar-toggle    aria-expanded    true

Radar Button And Panel Are Not Shown Without Places
    [Tags]    AC-05
    Search City    Mannheim
    Open Radar
    Wait For Radar Map
    Set Filters    Stays    10    0
    Set Walking Budget    10
    Element Should Not Be Visible    id=radar
    Element Should Not Be Visible    id=radar-toggle
    Click Button    css=#cards button[data-action="drop-time"]
    Element Should Be Visible    id=radar-toggle
    Element Should Be Visible    id=radar

The Map Is Not Loaded Before The Radar Is Opened
    [Tags]    AC-06
    Search City    Mannheim
    Sleep    1s
    Page Should Not Contain Element    css=script[src="maps/mannheim.js"]
    Page Should Not Contain Element    css=#radar-svg .radar-map
    Open Radar
    Wait Until Page Contains Element    css=#radar-svg .radar-map    timeout=15s
    Page Should Contain Element    css=script[src="maps/mannheim.js"]

Mannheim Radar Draws A Map Under The Rings
    [Tags]    AC-06
    Search City    Mannheim
    Open Radar
    Wait For Radar Map
    Wait Until Page Contains Element    css=#radar-svg .radar-map path.map-major    timeout=15s
    FOR    ${layer}    IN    main    minor    rail    water    parks    river
        Page Should Contain Element    css=#radar-svg .radar-map path.map-${layer}
    END
    Element Should Be Visible    id=radar-attribution
    Element Should Contain    id=radar-attribution    © OpenStreetMap contributors
    ${markers}=    Get Element Count    css=#radar-svg .radar-point
    Should Be Equal As Integers    ${markers}    10

Map Uses The Same Scale As The Rings
    [Tags]    AC-06
    Search City    Mannheim
    Open Radar
    Wait For Radar Map
    Set Walking Budget    15
    Wait Until Page Contains Element    css=#radar-svg .radar-map    timeout=15s
    Element Attribute Value Should Be    css=#radar-svg .radar-map    data-outer-minutes    15
    Element Attribute Value Should Be    css=#radar-svg .radar-map    data-outer-metres    962
    Set Walking Budget    0
    Element Attribute Value Should Be    css=#radar-svg .radar-map    data-outer-minutes    90
    Element Attribute Value Should Be    css=#radar-svg .radar-map    data-outer-metres    5769

Minor Streets Are Hidden When The Radar Is Zoomed Out
    [Tags]    AC-06
    Search City    Mannheim
    Open Radar
    Wait For Radar Map
    Wait Until Page Contains Element    css=#radar-svg .radar-map    timeout=15s
    Element Attribute Value Should Be    css=#radar-svg .radar-map    data-zoom    far
    Element Should Not Be Visible    css=#radar-svg .radar-map path.map-minor
    Set Walking Budget    15
    Element Attribute Value Should Be    css=#radar-svg .radar-map    data-zoom    near
    Element Should Be Visible    css=#radar-svg .radar-map path.map-minor

Guides Without A Map Keep The Plain Radar
    [Tags]    AC-06
    Open Radar
    Page Should Not Contain Element    css=#radar-svg .radar-map
    Element Should Not Be Visible    id=radar-attribution
    Search City    Mannheim
    Wait Until Page Contains Element    css=#radar-svg .radar-map    timeout=15s
    Search City    Barcelona
    Page Should Not Contain Element    css=#radar-svg .radar-map
    Element Should Not Be Visible    id=radar-attribution
    Page Should Contain Element    css=#radar-svg .radar-point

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
    Set Leave Time    840
    Place Names Should Be    Neckar Table    Quadrat Kitchen    Planken Counter    Fountain Walk
    Element Text Should Be    css=article[data-place="quadrat-kitchen"] .hours-text    Arrive 14:08 · closes 14:30
    Element Attribute Value Should Be    css=article[data-place="quadrat-kitchen"]    data-hours    closing
    Element Text Should Be    css=article[data-place="planken-counter"] .hours-text    Arrive 14:12 · open until 15:00

Reset Clears The Time And Without A Time Nothing New Is Shown
    [Tags]    AC-07
    Search City    Mannheim
    Page Should Not Contain Element    css=.hours-text
    Element Attribute Value Should Be    css=button[data-leave="any"]    aria-pressed    true
    Element Should Be Disabled    id=open-only
    Set Leave Time    720
    Element Should Be Enabled    id=open-only
    Click Button    id=reset
    Element Attribute Value Should Be    css=button[data-leave="any"]    aria-pressed    true
    Element Should Be Disabled    id=open-only
    Page Should Not Contain Element    css=.hours-text

Empty Result Offers To Show Closed Places
    [Tags]    AC-07
    Search City    Mannheim
    Set Filters    Restaurants    10    0
    Set Walking Budget    15
    Set Leave Time    1320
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
    Click Button    css=button[data-leave="now"]
    Element Attribute Value Should Be    css=button[data-leave="now"]    aria-pressed    true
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

Open Radar
    ${expanded}=    Get Element Attribute    id=radar-toggle    aria-expanded
    IF    '${expanded}' != 'true'
        Click Button    id=radar-toggle
    END
    Element Should Be Visible    id=radar

Wait For Radar Map
    Wait Until Page Contains Element    css=#radar-svg .radar-map    timeout=15s

Set Leave Time
    [Arguments]    ${minutes}
    Click Button    css=button[data-leave="${minutes}"]

Set Price Limit
    [Arguments]    ${level}
    Click Button    css=button[data-price="${level}"]
