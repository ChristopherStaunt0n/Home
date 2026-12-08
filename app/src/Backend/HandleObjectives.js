import { questioning } from "./DatabaseConnection.js";
import { isPublic, isPrivate } from "./HandleGeneral.js";
import { ChoreInArray } from "./HandleRoutine.js";
import { days, ConvertWeekSimple } from "./HandleDates.js";

//Gets all objectives within specified dates if any based on mode
//M = Which mode (public vs private)
//DA = Start date (older)
//DB = End date (newer)
async function GetObjectives(M, DA, DB) {

    let gatheredWeeks = null;
    let DateA = DA != undefined && DA != null ? DA : null;
    let DateB = DB != undefined && DB != null ? DB : null;
    let mysqlCode = "SELECT Week, ";

    if (M == undefined || M == null) {
        mysqlCode += "Public, Private, Schedule FROM agenda";
    }
    if (isPublic(M)) {
        mysqlCode += "Public, Schedule FROM agenda";
    }
    else if (isPrivate(M)) {
        mysqlCode += "Private, Schedule FROM agenda";
    }

    if (DateA == null && DateB == null) {
        gatheredWeeks = JSON.parse(await questioning(
            mysqlCode, []
        ));
    }
    else if (DateA == null || DateB == null) {
        if (DateA == null) {
            mysqlCode += " WHERE Week <= ?";
        }
        else {
            mysqlCode += " WHERE Week >= ?";
        }
        gatheredWeeks = JSON.parse(await questioning(
            mysqlCode, [DateA != null ? DateA : DateB]
        ));
    }
    else {
        mysqlCode += " WHERE Week BETWEEN ? AND ?";
        gatheredWeeks = JSON.parse(await questioning(
            mysqlCode, [DateA, DateB]
        ));
    }

    let routineIDs = [];
    let Schedules = [];
    for (let i = 0; i < gatheredWeeks.length; i++) {
        let rID = gatheredWeeks[i].Schedule;
        if (!routineIDs.includes(rID)) {
            routineIDs.push(rID);
            let Schedule = JSON.parse(await questioning(
                "SELECT Schedule FROM routine WHERE ID = ?", [rID]
            ));
            Schedules.push(Schedule[0]);
        }
    }

    let Weeks_Days = [];
    for (let i = 0; i < gatheredWeeks.length; i++) {
        Weeks_Days.push(GenerateDaysFromWeek(M, gatheredWeeks[i], GetRoutineFromArray(M, Schedules, gatheredWeeks[i].Schedule)));
    }

    let temp_Weeks_Days = [];
    for (let x = 0; x < Weeks_Days.length; x++) {
        for (let y = 0; y < Weeks_Days[x].length; y++) {
            temp_Weeks_Days.push(Weeks_Days[x][y]);
        }
    }
    Weeks_Days = temp_Weeks_Days;
    temp_Weeks_Days = null;
    return Weeks_Days;
}

//Returns routine match id from provided array
//M = Mode (public vs private)
//S = Array of routines
//I = Routine's id
function GetRoutineFromArray(M, S, I) {
    for (let k = 0; k < S.length; k++) {
        if (S[k].Schedule.trueID == I) {
            if (M == undefined || M == null) {
                return {
                    public: S[k].Schedule.public,
                    private: S[k].Schedule.private
                };
            }
            if (isPublic(M)) {
                return {
                    public: S[k].Schedule.public
                };
            }
            else if (isPrivate(M)) {
                return {
                    private: S[k].Schedule.private
                };
            }
        }
    }
}

//Converts week data into array of daily objective json data
//M = Mode (public vs private)
//W = Week's data
//R = Week's routines
function GenerateDaysFromWeek(M, W, R) {
    let Days = [];
    for (let j = 0; j < days.length; j++) {
        let DayData = GetDayData(days[j], M, W, R);
        Days.push(FormatObjectives(DayData.date, DayData.tasks, DayData.schedule));
    }
    return Days;
}

//Creates a partially formatted daily objectives json of day's objectives
//D = Which day
//M = Mode (public vs private)
//W = Week's data
//R = Week's routines
function GetDayData(D, M, W, R) {
    let J = {
        date: GetDayData_Date(D, W.Week),
        tasks: null,
        schedule: null
    };
    if (M == undefined || M == null) {
        J.tasks = GetDayData_Tasks(D, W.Public.daily).concat(GetDayData_Tasks(D, W.Private.daily));
    }
    if (isPublic(M)) {
        J.tasks = GetDayData_Tasks(D, W.Public.daily);
    }
    else if (isPrivate(M)) {
        J.tasks = GetDayData_Tasks(D, W.Private.daily);
    }
    J.schedule = GetDayData_Routines(D, M, W, R);
    return J;
}

//Returns date of day in week based on provided Sunday's date
//D = Which day of the week
//W = Date of week's Sunday
function GetDayData_Date(D, W) {
    let theDate = new Date(W);//AdjustForDST_SE(new Date(W));//Issue with weeks of DLST?
    let daysAdded = 0;
    for (let j = 0; j < days.length; j++) {
        if (days[j] === D) {
            daysAdded = j;
            break;
        }
    }
    theDate.setUTCDate(theDate.getUTCDate() + daysAdded);
    return theDate;
}

//Returns tasks of specified day in provided week's daily data
//D = Which day of the week
//W = Array of daily data
function GetDayData_Tasks(D, W) {
    switch (D) {
        case "Sunday":
            return W.sunday.tasks;
        case "Monday":
            return W.monday.tasks;
        case "Tuesday":
            return W.tuesday.tasks;
        case "Wednesday":
            return W.wednesday.tasks;
        case "Thursday":
            return W.thursday.tasks;
        case "Friday":
            return W.friday.tasks;
        case "Saturday":
            return W.saturday.tasks;
    }
}

//Gets formatted routines for that day (includes weekly if sunday)
//D = Which day
//M = Mode (public vs private)
//W = Week's data
//R = Week's routines
function GetDayData_Routines(D, M, W, R) {

    let usePublic = false;
    let usePrivate = false;
    let schedule = [];

    if (M == undefined || M == null) {
        usePublic = true;
        usePrivate = true;
    }
    if (isPublic(M)) {
        usePublic = true;
    }
    else if (isPrivate(M)) {
        usePrivate = true;
    }

    if (usePublic) {
        if (D === "Sunday") {
            let WeeklyRoutines = GetRoutines("Week", 0, R);
            let WeeklyRoutinesCompleted = GetCompletedRoutines("Week", 0, W);
            for (let r = 0; r < WeeklyRoutines.length; r++) {
                if (WeeklyRoutines[r].important) {
                    if (ChoreInArray(WeeklyRoutinesCompleted, WeeklyRoutines[r])) {
                        schedule.push({
                            title: WeeklyRoutines[r].chore,
                            status: true
                        });
                    }
                    else {
                        schedule.push({
                            title: WeeklyRoutines[r].chore,
                            status: false
                        });
                    }
                }
            }
        }
        let DaysRoutines = GetRoutines(D, 0, R);
        let DaysRoutinesCompleted = GetCompletedRoutines(D, 0, W);
        for (let r = 0; r < DaysRoutines.length; r++) {
            if (DaysRoutines[r].important) {
                if (ChoreInArray(DaysRoutinesCompleted, DaysRoutines[r])) {
                    schedule.push({
                        title: DaysRoutines[r].chore,
                        status: true
                    });
                }
                else {
                    schedule.push({
                        title: DaysRoutines[r].chore,
                        status: false
                    });
                }
            }
        }
    }

    if (usePrivate) {
        if (D === "Sunday") {
            let WeeklyRoutines = GetRoutines("Week", 1, R);
            let WeeklyRoutinesCompleted = GetCompletedRoutines("Week", 1, W);
            for (let r = 0; r < WeeklyRoutines.length; r++) {
                if (WeeklyRoutines[r].important) {
                    if (ChoreInArray(WeeklyRoutinesCompleted, WeeklyRoutines[r])) {
                        schedule.push({
                            title: WeeklyRoutines[r].chore,
                            status: true
                        });
                    }
                    else {
                        schedule.push({
                            title: WeeklyRoutines[r].chore,
                            status: false
                        });
                    }
                }
            }
        }
        let DaysRoutines = GetRoutines(D, 1, R);
        let DaysRoutinesCompleted = GetCompletedRoutines(D, 1, W);
        for (let r = 0; r < DaysRoutines.length; r++) {
            if (DaysRoutines[r].important) {
                if (ChoreInArray(DaysRoutinesCompleted, DaysRoutines[r])) {
                    schedule.push({
                        title: DaysRoutines[r].chore,
                        status: true
                    });
                }
                else {
                    schedule.push({
                        title: DaysRoutines[r].chore,
                        status: false
                    });
                }
            }
        }
    }
    return schedule;
}

//
//D = Which day
//M = Mode (public vs private)
//R = Week's routines
function GetRoutines(D, M, R) {

    let usePublic = false;
    let usePrivate = false;
    let routines = [];

    if (M == undefined || M == null) {
        usePublic = true;
        usePrivate = true;
    }
    if (isPublic(M)) {
        usePublic = true;
    }
    else if (isPrivate(M)) {
        usePrivate = true;
    }

    if (usePublic) {
        for (let u = 0; u < R.public.length; u++) {
            if (R.public[u].days.includes(D)) {
                routines.push(R.public[u]);
            }
        }
    }

    if (usePrivate) {
        for (let u = 0; u < R.private.length; u++) {
            if (R.private[u].days.includes(D)) {
                routines.push(R.private[u]);
            }
        }
    }

    return routines;
}

//Gets completed routines from provided week data based on specified conditions
//D = Which day
//M = Mode (public vs private)
//W = Week's data
function GetCompletedRoutines(D, M, W) {
    switch (D) {
        case "Sunday":
            return M == 0 ? W.Public.daily.sunday.routinesDone : W.Private.daily.sunday.routinesDone;
        case "Monday":
            return M == 0 ? W.Public.daily.monday.routinesDone : W.Private.daily.monday.routinesDone;
        case "Tuesday":
            return M == 0 ? W.Public.daily.tuesday.routinesDone : W.Private.daily.tuesday.routinesDone;
        case "Wednesday":
            return M == 0 ? W.Public.daily.wednesday.routinesDone : W.Private.daily.wednesday.routinesDone;
        case "Thursday":
            return M == 0 ? W.Public.daily.thursday.routinesDone : W.Private.daily.thursday.routinesDone;
        case "Friday":
            return M == 0 ? W.Public.daily.friday.routinesDone : W.Private.daily.friday.routinesDone;
        case "Saturday":
            return M == 0 ? W.Public.daily.saturday.routinesDone : W.Private.daily.saturday.routinesDone;
        case "Week":
            let WeekRef = [].concat(GetCompletedRoutines("Sunday", M, W));
            WeekRef = WeekRef.concat(GetCompletedRoutines("Monday", M, W));
            WeekRef = WeekRef.concat(GetCompletedRoutines("Tuesday", M, W));
            WeekRef = WeekRef.concat(GetCompletedRoutines("Wednesday", M, W));
            WeekRef = WeekRef.concat(GetCompletedRoutines("Thursday", M, W));
            WeekRef = WeekRef.concat(GetCompletedRoutines("Friday", M, W));
            WeekRef = WeekRef.concat(GetCompletedRoutines("Sunday", M, W));
            WeekRef = WeekRef.filter(rout => rout.days.includes("Week"));
            return WeekRef;
        default:
            throw new Error("Error: Could tell which day to gather completed routines from!");
    }
}

//Formats provided tasks and routines into an objective json
//D = Date of objectives
//T = Array of tasks
//R = Json holding array of completed & total routines
function FormatObjectives(D, T, R) {
    let J = {
        date: ConvertWeekSimple(D),
        tasks: [],
        routines: []
    };
    for (let i = 0; i < T.length; i++) {
        J.tasks.push({
            title: T[i].goal,
            status: T[i].complete
        });
    }
    J.routines = R;
    return J;
}

export { GetObjectives };