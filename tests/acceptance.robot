*** Settings ***
Documentation       Browser acceptance checks for the offline Barcelona prototype.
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
    Input Text    id=city    Barcelona
    Click Button    css=#city-form button
    Set Filters    Restaurants    10    0
    ${actual}=    Visible Place Names
    Sort List    ${actual}
    ${expected}=    Create List    Market Kitchen    Olive Table
    Lists Should Be Equal    ${actual}    ${expected}
    Click Button    css=button[aria-label="Details for Market Kitchen"]
    Element Text Should Be    id=dialog-title    Market Kitchen
    Element Should Contain    id=dialog-body    10,000 m

Compare Two Restaurants And Choose One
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

*** Keywords ***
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
