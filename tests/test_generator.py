import pytest
import os
import json
import datetime
import configparser
from generate_consolidated_json_ultra_fast import dates_in_year, find_all_solutions, process_date_optimized

def test_process_date_optimized():
    # Setup minimal config
    config = configparser.ConfigParser()
    config.read('puzzle-a-day.ini', encoding='utf-8')
    board = config['guanglu']['board']
    set1 = config['guanglu']['set1']
    set2 = config['guanglu']['set2']
    
    test_date = datetime.date(2025, 5, 5)
    date_str, data = process_date_optimized(test_date, board, set1, set2, max_display=2)
    
    assert date_str == '2025-05-05'
    assert data['date'] == '2025-05-05'
    assert 'main_solution' in data
    assert len(data['panels']) == 3
    
    # Check panel structure
    for panel in data['panels']:
        assert 'label' in panel
        assert 'total_solutions' in panel
        assert 'solutions' in panel
        assert len(panel['solutions']) <= 2

@pytest.mark.parametrize('date, piece_set, total', [
    # Counts confirmed by the separate solver in docs/project/src/solver
    (datetime.date(2026, 12, 25), 'set1', 25),
    (datetime.date(2026, 7, 6), 'set2', 4),
    (datetime.date(2026, 12, 21), 'set2', 0),
])
def test_solution_counts(date, piece_set, total):
    config = configparser.ConfigParser()
    config.read('puzzle-a-day.ini', encoding='utf-8')
    puzzle = config['guanglu']
    solutions, count = find_all_solutions(puzzle['board'], puzzle[piece_set], date, no_reflections=True)
    assert count == total

def test_dates_cover_the_whole_year():
    # Also for the current year, whose past days must not be dropped
    for year, days in ((datetime.date.today().year, None), (2027, 365), (2028, 366)):
        dates = dates_in_year(year)
        assert dates[0] == datetime.date(year, 1, 1)
        assert dates[-1] == datetime.date(year, 12, 31)
        assert days is None or len(dates) == days

def test_json_schema_validity():
    # Verify the structure of a solution dictionary
    from generate_consolidated_json_ultra_fast import solution_to_dict
    class MockSolution:
        def __init__(self):
            self.pieces = []
            self.board = "board"
        def __str__(self):
            return "emoji\nboard"
            
    sol_dict = solution_to_dict(MockSolution())
    assert 'pieces' in sol_dict
    assert 'board' in sol_dict
    assert 'emoji_board' in sol_dict
    assert isinstance(sol_dict['emoji_board'], list)
